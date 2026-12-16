import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { getUploadsBaseDir } from '@/lib/uploads';
import { authenticateRequest, handleApiError, parseJsonBody } from '@/lib/api';
import { deleteUploadedAsset } from '@/utils/mediaCleanup';

const MB = 1024 * 1024;
const GLOBAL_MAX_BYTES = 15 * MB;

interface FormatRule {
  label: string;
  extensions: string[];
  maxMb: number;
  maxBytes: number;
  resourceType: 'image' | 'video';
}

const FORMAT_RULES_BY_MIME: Record<string, FormatRule> = {
  'video/mp4': {
    label: 'MP4 video',
    extensions: ['.mp4'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  'video/webm': {
    label: 'WebM video',
    extensions: ['.webm'],
    maxMb: 15,
    maxBytes: 15 * MB,
    resourceType: 'video',
  },
  'image/gif': {
    label: 'GIF animated image',
    extensions: ['.gif'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  'image/png': {
    label: 'PNG image',
    extensions: ['.png'],
    maxMb: 5,
    maxBytes: 5 * MB,
    resourceType: 'image',
  },
  'image/jpeg': {
    label: 'JPEG image',
    extensions: ['.jpg', '.jpeg'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
  'image/webp': {
    label: 'WebP image',
    extensions: ['.webp'],
    maxMb: 3,
    maxBytes: 3 * MB,
    resourceType: 'image',
  },
};

const SUPPORTED_SUMMARY =
  'Supported formats: MP4 (.mp4, max 15 MB), WebM (.webm, max 15 MB), GIF (.gif, max 5 MB), PNG (.png, max 5 MB), JPEG (.jpg/.jpeg, max 3 MB), WebP (.webp, max 3 MB).';

// POST /api/uploads/media — Uploads validated image/gif/video to Cloudinary (or local /uploads fallback)
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    const formData = await req.formData();
    const file = formData.get('file');
    const folderRaw = formData.get('folder');

    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          code: 'NO_FILE',
          message: 'Please select a file to upload.',
        },
        { status: 400 }
      );
    }

    if (file.size > GLOBAL_MAX_BYTES) {
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `File exceeds the maximum upload limit of 15 MB. ${SUPPORTED_SUMMARY}`,
        },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name || '').toLowerCase();
    const rule = FORMAT_RULES_BY_MIME[file.type];

    if (!rule || (ext && !rule.extensions.includes(ext))) {
      return NextResponse.json(
        {
          success: false,
          code: 'UNSUPPORTED_FORMAT',
          message: `Unsupported file format "${ext || file.type}". ${SUPPORTED_SUMMARY}`,
        },
        { status: 400 }
      );
    }

    if (file.size > rule.maxBytes) {
      const actualMb = (file.size / MB).toFixed(2);
      return NextResponse.json(
        {
          success: false,
          code: 'FILE_TOO_LARGE',
          message: `File is too large (${actualMb} MB). ${rule.label} (${rule.extensions.join('/')}) must be ${rule.maxMb} MB or smaller.`,
        },
        { status: 400 }
      );
    }

    const folder = typeof folderRaw === 'string' && folderRaw.trim() ? folderRaw : 'terminal-portfolio';
    const isVideo = rule.resourceType === 'video';
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isCloudinaryConfigured) {
      const result = await new Promise<{
        secure_url: string;
        public_id: string;
        resource_type: string;
        bytes: number;
      }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: isVideo ? 'video' : 'image',
          },
          (err, uploadResult) => {
            if (err || !uploadResult) {
              reject(err || new Error('Cloudinary upload failed'));
            } else {
              resolve({
                secure_url: uploadResult.secure_url,
                public_id: uploadResult.public_id,
                resource_type: uploadResult.resource_type,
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
          message: 'Uploaded to Cloudinary.',
          data: {
            url: result.secure_url,
            publicId: result.public_id,
            resourceType: result.resource_type,
            bytes: result.bytes,
            provider: 'cloudinary',
          },
        },
        { status: 201 }
      );
    }

    const uploadsDir = getUploadsBaseDir();
    const resolvedExt = ext || rule.extensions[0];
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${resolvedExt}`;
    const destination = path.join(uploadsDir, safeName);
    await fs.promises.writeFile(destination, buffer);

    return NextResponse.json(
      {
        success: true,
        message: 'Uploaded to local media storage.',
        data: {
          url: `/uploads/${safeName}`,
          publicId: safeName,
          resourceType: isVideo ? 'video' : 'image',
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

// DELETE /api/uploads/media — Deletes an uploaded image/video from Cloudinary or local /uploads
export async function DELETE(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    const body = (await parseJsonBody(req)) as {
      publicId?: unknown;
      url?: unknown;
      resourceType?: unknown;
    } | null;

    const publicId = typeof body?.publicId === 'string' ? body.publicId : '';
    const url = typeof body?.url === 'string' ? body.url : '';
    const resourceType = body?.resourceType === 'video' ? 'video' : 'image';

    if (!publicId && !url) {
      return NextResponse.json(
        { success: false, message: 'Provide publicId or url to delete.' },
        { status: 400 }
      );
    }

    const deleted = await deleteUploadedAsset({ publicId, url, resourceType });
    return NextResponse.json({
      success: true,
      deleted,
      message: deleted ? 'Uploaded media deleted.' : 'No matching asset found to delete.',
    });
  } catch (err) {
    return handleApiError(err);
  }
}
