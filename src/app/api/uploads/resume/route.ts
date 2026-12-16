import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { ensureUploadSubdir } from '@/lib/uploads';
import { authenticateRequest, handleApiError } from '@/lib/api';

const RESUME_MAX_BYTES = 5 * 1024 * 1024;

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
