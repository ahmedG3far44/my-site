import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { cloudinary, isCloudinaryConfigured } from '@/config/cloudinary';
import { buildUniqueWallpaperId, ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { authenticateRequest, handleApiError } from '@/lib/api';

// POST /api/config/wallpapers/sync — Recover previously uploaded Cloudinary wallpapers into MongoDB
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const config = await SiteConfig.findOne();
    if (!config) {
      return NextResponse.json(
        { success: false, message: 'Site configuration not found.' },
        { status: 404 }
      );
    }

    const repairedDuplicates = await ensureUniqueWallpaperIds(config);

    if (!isCloudinaryConfigured) {
      return NextResponse.json({
        success: true,
        restoredCount: 0,
        message: repairedDuplicates
          ? 'Repaired duplicate wallpaper IDs in database.'
          : 'Cloudinary is not configured on the server.',
        data: config,
      });
    }

    type CloudinaryResource = {
      public_id: string;
      secure_url: string;
      resource_type?: string;
      display_name?: string;
      bytes?: number;
    };

    const fetchByType = async (
      resourceType: 'image' | 'video'
    ): Promise<CloudinaryResource[]> => {
      try {
        const result = (await cloudinary.api.resources({
          type: 'upload',
          resource_type: resourceType,
          prefix: 'terminal-portfolio/wallpapers',
          max_results: 50,
        })) as { resources?: CloudinaryResource[] };
        return result.resources || [];
      } catch {
        return [];
      }
    };

    const [images, videos] = await Promise.all([fetchByType('image'), fetchByType('video')]);
    const allResources = [
      ...images.map((r) => ({ ...r, mediaType: 'image' as const })),
      ...videos.map((r) => ({ ...r, mediaType: 'video' as const })),
    ];

    let restoredCount = 0;
    let updatedSizeCount = 0;
    for (const asset of allResources) {
      const existingMatch = config.wallpapers.find(
        (w) => w.publicId === asset.public_id || w.url === asset.secure_url
      );
      if (!existingMatch) {
        const baseName =
          asset.display_name ||
          asset.public_id.split('/').pop() ||
          `Wallpaper ${config.wallpapers.length + 1}`;
        config.wallpapers.push({
          id: buildUniqueWallpaperId(asset.public_id || asset.secure_url),
          name: baseName.slice(0, 60),
          url: asset.secure_url,
          isPreset: false,
          publicId: asset.public_id,
          mediaType: asset.mediaType,
          sizeBytes: typeof asset.bytes === 'number' && asset.bytes > 0 ? asset.bytes : 0,
        });
        restoredCount += 1;
      } else if (
        typeof asset.bytes === 'number' &&
        asset.bytes > 0 &&
        (!existingMatch.sizeBytes || existingMatch.sizeBytes === 0)
      ) {
        existingMatch.sizeBytes = asset.bytes;
        updatedSizeCount += 1;
      }
    }

    if (restoredCount > 0 || updatedSizeCount > 0) {
      await ensureUniqueWallpaperIds(config);
      config.markModified('wallpapers');
      await config.save();
    }

    return NextResponse.json({
      success: true,
      restoredCount,
      message:
        restoredCount > 0
          ? `Restored ${restoredCount} previously uploaded wallpaper${restoredCount === 1 ? '' : 's'} from Cloudinary.`
          : repairedDuplicates
            ? 'Repaired duplicate wallpaper IDs and synced all Cloudinary wallpapers.'
            : 'All Cloudinary wallpapers are already synced in your database.',
      data: config,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
