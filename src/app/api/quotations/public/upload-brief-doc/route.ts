import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { ensureUploadSubdir } from '@/lib/uploads';
import { handleApiError } from '@/lib/api';

const BRIEF_DOC_MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_BRIEF_MIMES: Record<string, string[]> = {
  'application/pdf': ['.pdf'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
};

// POST /api/quotations/public/upload-brief-doc
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_FILE',
          message: 'Please select a PDF or Word document to upload.',
        },
        { status: 400 }
      );
    }

    const rawExt = path.extname(file.name || '').toLowerCase();
    const allowedExts = ALLOWED_BRIEF_MIMES[file.type];
    const validByMime = Boolean(allowedExts && (!rawExt || allowedExts.includes(rawExt)));
    const validByExtFallback =
      (file.type === 'application/octet-stream' || !file.type) &&
      ['.pdf', '.doc', '.docx'].includes(rawExt);

    if (!validByMime && !validByExtFallback) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message:
            'Unsupported document format. Please upload a PDF (.pdf) or Word (.doc, .docx) file up to 10 MB.',
        },
        { status: 400 }
      );
    }

    if (file.size > BRIEF_DOC_MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: 'Brief document exceeds the maximum size of 10 MB.',
        },
        { status: 400 }
      );
    }

    const ext = ['.pdf', '.doc', '.docx'].includes(rawExt)
      ? rawExt
      : allowedExts?.[0] || '.pdf';

    const safeBase = path
      .basename(file.name || 'project-brief', rawExt || ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 48);
    const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase || 'brief'}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const resolvedMime =
      ext === '.pdf'
        ? 'application/pdf'
        : ext === '.doc'
          ? 'application/msword'
          : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (isCloudinaryConfigured) {
      const result = await new Promise<{ secure_url: string; bytes: number }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'terminal-portfolio/quotation-briefs',
              resource_type: 'raw',
              public_id: safeName,
            },
            (err, uploadResult) => {
              if (err || !uploadResult) {
                reject(err || new Error('Cloudinary brief upload failed'));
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
          message: 'Project brief document uploaded.',
          data: {
            url: result.secure_url,
            fileName: file.name || safeName,
            mimeType: resolvedMime,
            bytes: result.bytes || file.size,
          },
        },
        { status: 201 }
      );
    }

    const quotationBriefsDir = ensureUploadSubdir('quotations', 'briefs');
    const destination = path.join(quotationBriefsDir, safeName);
    await fs.promises.writeFile(destination, buffer);

    return NextResponse.json(
      {
        success: true,
        message: 'Project brief document uploaded.',
        data: {
          url: `/uploads/quotations/briefs/${safeName}`,
          fileName: file.name || safeName,
          mimeType: resolvedMime,
          bytes: file.size,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
