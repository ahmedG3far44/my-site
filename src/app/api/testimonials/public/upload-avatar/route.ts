import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { getUploadsBaseDir } from '@/lib/uploads';
import { handleApiError } from '@/lib/api';

const MB = 1024 * 1024;
const AVATAR_RULES: Record<string, { label: string; exts: string[]; maxMb: number; maxBytes: number }> = {
  'image/png': { label: 'PNG', exts: ['.png'], maxMb: 5, maxBytes: 5 * MB },
  'image/gif': { label: 'GIF', exts: ['.gif'], maxMb: 5, maxBytes: 5 * MB },
  'image/jpeg': { label: 'JPEG', exts: ['.jpg', '.jpeg'], maxMb: 3, maxBytes: 3 * MB },
  'image/webp': { label: 'WebP', exts: ['.webp'], maxMb: 3, maxBytes: 3 * MB },
};

// POST /api/testimonials/public/upload-avatar — Public profile image upload for clients
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_FILE',
          message: 'Please select a profile image to upload.',
        },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || '').toLowerCase();
    const rule = AVATAR_RULES[file.type];
    if (!rule || (ext && !rule.exts.includes(ext))) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message: `Unsupported image format "${ext || file.type}". Allowed: PNG/GIF (max 5 MB), JPEG/WebP (max 3 MB).`,
        },
        { status: 400 }
      );
    }

    if (file.size > rule.maxBytes) {
      const mb = (file.size / MB).toFixed(2);
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `Profile image is too large (${mb} MB). ${rule.label} files must be ${rule.maxMb} MB or smaller.`,
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    if (isCloudinaryConfigured) {
      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            { folder: 'terminal-portfolio/testimonials', resource_type: 'image' },
            (err, uploadResult) => {
              if (err || !uploadResult) {
                reject(err || new Error('Cloudinary upload failed'));
              } else {
                resolve({
                  secure_url: uploadResult.secure_url,
                  public_id: uploadResult.public_id,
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
          data: {
            url: result.secure_url,
            publicId: result.public_id,
            provider: 'cloudinary',
          },
        },
        { status: 201 }
      );
    }

    const uploadsDir = getUploadsBaseDir();
    const resolvedExt = ext || rule.exts[0];
    const safeName = `avatar-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${resolvedExt}`;
    await fs.promises.writeFile(path.join(uploadsDir, safeName), buffer);

    return NextResponse.json(
      {
        success: true,
        data: {
          url: `/uploads/${safeName}`,
          publicId: safeName,
          provider: 'local',
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
