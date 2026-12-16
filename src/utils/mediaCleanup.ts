import fs from 'fs';
import path from 'path';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { getUploadsBaseDir } from '../lib/uploads';

function getUploadsDir(): string {
  return getUploadsBaseDir();
}

/**
 * Safely deletes an uploaded image/video asset from Cloudinary or local /uploads storage.
 */
export async function deleteUploadedAsset(options: {
  publicId?: string;
  url?: string;
  resourceType?: 'image' | 'video';
}): Promise<boolean> {
  const { publicId = '', url = '', resourceType = 'image' } = options;

  try {
    // 1. Delete from Cloudinary if it's a Cloudinary asset
    if (isCloudinaryConfigured && publicId && (!url || url.includes('res.cloudinary.com'))) {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
      return true;
    }

    // 2. Delete from local /uploads folder if URL points to /uploads/<file>
    if (url.includes('/uploads/')) {
      const relativePart = url.split('/uploads/')[1]?.split('?')[0];
      if (relativePart) {
        const safeName = path.basename(relativePart);
        const uploadsDir = getUploadsDir();
        const candidates = [
          path.join(uploadsDir, safeName),
          path.join(uploadsDir, 'resumes', safeName),
        ];
        for (const filePath of candidates) {
          if (fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
            await fs.promises.unlink(/*turbopackIgnore: true*/ filePath);
            return true;
          }
        }
      }
    } else if (publicId && !publicId.includes('/') && !publicId.includes('..')) {
      const filePath = path.join(getUploadsDir(), path.basename(publicId));
      if (fs.existsSync(/*turbopackIgnore: true*/ filePath)) {
        await fs.promises.unlink(/*turbopackIgnore: true*/ filePath);
        return true;
      }
    }
  } catch (err) {
    console.warn('[mediaCleanup] Failed to delete uploaded asset:', err);
  }

  return false;
}
