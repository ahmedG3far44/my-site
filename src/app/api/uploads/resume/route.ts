import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { ensureDatabaseReady } from '@/config/db';
import { env } from '@/config/env';
import { getUploadsBaseDir, ensureUploadSubdir } from '@/lib/uploads';
import { authenticateRequest, handleApiError } from '@/lib/api';
import { About } from '@/models/About';

export const dynamic = 'force-dynamic';

const RESUME_MAX_BYTES = 5 * 1024 * 1024;
const CLOUDINARY_RESUME_FOLDER = 'terminal-portfolio/resumes/';

interface ParsedCloudinaryUrl {
  cloudName: string;
  resourceType: 'raw' | 'image' | 'video';
  deliveryType: string;
  publicId: string;
  format: string;
}

function sanitizeDownloadFileName(raw?: string): string {
  const cleaned = (raw || 'resume.pdf')
    .replace(/[\r\n"\\/:*?<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'resume.pdf';
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
}

function parseCloudinaryUrl(rawUrl: string): ParsedCloudinaryUrl | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname !== 'res.cloudinary.com') return null;
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length < 4) return null;

    const [cloudName, resourceTypeRaw, deliveryType, ...rest] = segments;
    if (!['raw', 'image', 'video'].includes(resourceTypeRaw)) return null;
    const resourceType = resourceTypeRaw as 'raw' | 'image' | 'video';

    const idSegments = /^v\d+$/.test(rest[0] || '') ? rest.slice(1) : rest;
    if (idSegments.length === 0) return null;

    const joined = decodeURIComponent(idSegments.join('/'));
    if (resourceType === 'raw') {
      return { cloudName, resourceType, deliveryType, publicId: joined, format: '' };
    }

    const dotIdx = joined.lastIndexOf('.');
    if (dotIdx > 0) {
      return {
        cloudName,
        resourceType,
        deliveryType,
        publicId: joined.slice(0, dotIdx),
        format: joined.slice(dotIdx + 1),
      };
    }
    return { cloudName, resourceType, deliveryType, publicId: joined, format: 'pdf' };
  } catch {
    return null;
  }
}

function buildPdfHeaders(fileName: string): Record<string, string> {
  const safeName = sanitizeDownloadFileName(fileName);
  const asciiFallback = safeName.replace(/[^\x20-\x7E]+/g, '_') || 'resume.pdf';
  return {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(safeName)}`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
  };
}

// GET /api/uploads/resume — Serves uploaded PDF resume inline (bypasses Cloudinary public PDF 401 ACL via server-side signed download)
export async function GET(req: NextRequest) {
  try {
    const requestedUrl = req.nextUrl.searchParams.get('url')?.trim() || '';
    const requestedName = req.nextUrl.searchParams.get('name')?.trim() || '';

    await ensureDatabaseReady();
    const about = await About.findOne().select('resumeUrl resumeFileName').lean();
    const savedUrl = about?.resumeUrl?.trim() || '';
    const savedName = about?.resumeFileName?.trim() || '';

    let targetUrl = savedUrl;
    let fileName = requestedName || savedName || 'resume.pdf';

    if (requestedUrl) {
      const parsedRequested = parseCloudinaryUrl(requestedUrl);
      const isMatchingSaved = Boolean(savedUrl && requestedUrl === savedUrl);
      const isOwnCloudinaryResume = Boolean(
        parsedRequested &&
          isCloudinaryConfigured &&
          parsedRequested.cloudName === env.CLOUDINARY_CLOUD_NAME &&
          parsedRequested.publicId.startsWith(CLOUDINARY_RESUME_FOLDER)
      );
      const isLocalResume =
        requestedUrl.startsWith('/uploads/resumes/') && !requestedUrl.includes('..');

      if (!isMatchingSaved && !isOwnCloudinaryResume && !isLocalResume) {
        return NextResponse.json(
          { success: false, message: 'Forbidden resume preview URL.' },
          { status: 403 }
        );
      }

      targetUrl = requestedUrl;
    }

    if (!targetUrl) {
      return NextResponse.json(
        { success: false, message: 'No PDF resume has been uploaded yet.' },
        { status: 404 }
      );
    }

    // 1. Local disk resume (/uploads/resumes/...)
    if (targetUrl.startsWith('/uploads/')) {
      const relativeSegments = targetUrl
        .replace(/^\/uploads\//, '')
        .split('?')[0]
        .split('/')
        .filter(Boolean);

      if (
        relativeSegments.length === 0 ||
        relativeSegments.some((seg) => seg === '..' || seg.includes('\\'))
      ) {
        return NextResponse.json({ success: false, message: 'Invalid resume path.' }, { status: 400 });
      }

      const candidateDirs = [getUploadsBaseDir(), path.join(process.cwd(), 'uploads')];
      let resolvedFile: string | null = null;
      for (const baseDir of candidateDirs) {
        const fullPath = path.resolve(/*turbopackIgnore: true*/ baseDir, ...relativeSegments);
        const normalizedBase = path.resolve(/*turbopackIgnore: true*/ baseDir);
        if (!fullPath.startsWith(normalizedBase + path.sep) && fullPath !== normalizedBase) {
          continue;
        }
        if (
          fs.existsSync(/*turbopackIgnore: true*/ fullPath) &&
          fs.statSync(/*turbopackIgnore: true*/ fullPath).isFile()
        ) {
          resolvedFile = fullPath;
          break;
        }
      }

      if (!resolvedFile) {
        return NextResponse.json(
          { success: false, message: 'Uploaded resume file was not found.' },
          { status: 404 }
        );
      }

      const fileBuffer = await fs.promises.readFile(/*turbopackIgnore: true*/ resolvedFile);
      return new NextResponse(fileBuffer, {
        status: 200,
        headers: buildPdfHeaders(fileName),
      });
    }

    // 2. Cloudinary resume (use server-signed download URL so PDFs work even when public PDF delivery is restricted)
    const parsedCloudinary = parseCloudinaryUrl(targetUrl);
    if (
      parsedCloudinary &&
      isCloudinaryConfigured &&
      parsedCloudinary.cloudName === env.CLOUDINARY_CLOUD_NAME
    ) {
      const signedDownloadUrl = cloudinary.utils.private_download_url(
        parsedCloudinary.publicId,
        parsedCloudinary.format,
        {
          resource_type: parsedCloudinary.resourceType,
          type: parsedCloudinary.deliveryType,
          expires_at: Math.floor(Date.now() / 1000) + 300,
        }
      );

      let upstream = await fetch(signedDownloadUrl, { cache: 'no-store' });
      if (!upstream.ok) {
        upstream = await fetch(targetUrl, { cache: 'no-store' });
      }

      if (!upstream.ok) {
        return NextResponse.json(
          {
            success: false,
            message: `Failed to retrieve PDF resume from storage (HTTP ${upstream.status}).`,
          },
          { status: 502 }
        );
      }

      const pdfBuffer = Buffer.from(await upstream.arrayBuffer());
      return new NextResponse(pdfBuffer, {
        status: 200,
        headers: buildPdfHeaders(fileName),
      });
    }

    // 3. External custom URL stored in About.resumeUrl
    if (/^https?:\/\//i.test(targetUrl)) {
      return NextResponse.redirect(targetUrl);
    }

    return NextResponse.json(
      { success: false, message: 'Invalid resume URL.' },
      { status: 400 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/uploads/resume — Uploads PDF resume
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_FILE',
          message: 'Please select a PDF resume file to upload.',
        },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || '').toLowerCase();
    if (file.type !== 'application/pdf' || (ext && ext !== '.pdf')) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message: 'Unsupported resume format. Only PDF (.pdf) files up to 5 MB are allowed.',
        },
        { status: 400 }
      );
    }

    if (file.size > RESUME_MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: 'Resume PDF exceeds the maximum allowed size of 5 MB.',
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeBase = path
      .basename(file.name || 'resume.pdf', '.pdf')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 40);
    const safeName = `${Date.now()}-${safeBase || 'resume'}.pdf`;

    if (isCloudinaryConfigured) {
      const result = await new Promise<{ secure_url: string; bytes: number }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'terminal-portfolio/resumes',
              resource_type: 'raw',
              public_id: safeName,
            },
            (err, uploadResult) => {
              if (err || !uploadResult) {
                reject(err || new Error('Cloudinary resume upload failed'));
              } else {
                resolve({
                  secure_url: uploadResult.secure_url,
                  bytes: uploadResult.bytes,
                });
              }
            }
          );
          stream.end(buffer);
        }
      );

      return NextResponse.json(
        {
          success: true,
          message: 'PDF resume uploaded successfully.',
          data: {
            url: result.secure_url,
            fileName: file.name || safeName,
            bytes: result.bytes || file.size,
          },
        },
        { status: 201 }
      );
    }

    const resumesDir = ensureUploadSubdir('resumes');
    const destination = path.join(resumesDir, safeName);
    await fs.promises.writeFile(destination, buffer);

    return NextResponse.json(
      {
        success: true,
        message: 'PDF resume uploaded successfully.',
        data: {
          url: `/uploads/resumes/${safeName}`,
          fileName: file.name || safeName,
          bytes: file.size,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
