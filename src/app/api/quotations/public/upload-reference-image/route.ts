import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { ensureUploadSubdir } from '@/lib/uploads';
import { handleApiError } from '@/lib/api';

const REF_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES: Record<string, string[]> = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
};

// POST /api/quotations/public/upload-reference-image
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_FILE',
          message: 'Please select an image to upload.',
        },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || '').toLowerCase();
    const allowedExts = ALLOWED_IMAGE_MIMES[file.type];
    if (!allowedExts || (ext && !allowedExts.includes(ext))) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message:
            'Unsupported image format. Please upload PNG, JPG, WebP, or GIF (max 5 MB).',
        },
        { status: 400 }
      );
    }

    if (file.size > REF_IMAGE_MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: 'Reference image exceeds the maximum size of 5 MB.',
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (isCloudinaryConfigured) {
      const result = await new Promise<{
        secure_url: string;
        public_id: string;
        bytes: number;
      }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'terminal-portfolio/quotation-references',
            resource_type: 'image',
          },
          (err, uploadResult) => {
            if (err || !uploadResult) {
              reject(err || new Error('Cloudinary upload failed'));
            } else {
              resolve({
                secure_url: uploadResult.secure_url,
                public_id: uploadResult.public_id,
                bytes: uploadResult.bytes,
              });
            }
          }
        );
        stream.end(buffer);
      });

      return NextResponse.json(
        {
          success: true,
          message: 'Reference image uploaded.',
          data: {
            url: result.secure_url,
            fileName: file.name || 'reference-image',
            bytes: result.bytes,
            provider: 'cloudinary',
          },
        },
        { status: 201 }
      );
    }

    const quotationImagesDir = ensureUploadSubdir('quotations', 'images');
    const resolvedExt = ext || allowedExts[0] || '.png';
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${resolvedExt}`;
    const destination = path.join(quotationImagesDir, safeName);
    await fs.promises.writeFile(destination, buffer);

    return NextResponse.json(
      {
        success: true,
        message: 'Reference image uploaded.',
        data: {
          url: `/uploads/quotations/images/${safeName}`,
          fileName: file.name || safeName,
          bytes: file.size,
          provider: 'local',
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
