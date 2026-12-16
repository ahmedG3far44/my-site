import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { IWallpaperItem, SiteConfig } from '@/models/SiteConfig';
import { wallpaperCreateSchema } from '@/schemas/validation';
import { buildUniqueWallpaperId, ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// POST /api/config/wallpapers — Immediately persist an uploaded custom wallpaper to MongoDB
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, wallpaperCreateSchema);
    if (parsed.error) return parsed.error;

    const { id, name, url, publicId, mediaType, sizeBytes, setActive } = parsed.data;

    const config = await SiteConfig.findOne();
    if (!config) {
      return NextResponse.json(
        { success: false, message: 'Site configuration not found.' },
        { status: 404 }
      );
    }

    await ensureUniqueWallpaperIds(config);

    const wallpaperId =
      id && !config.wallpapers.some((w) => w.id === id)
        ? id
        : buildUniqueWallpaperId(publicId || url || `${Date.now()}-${Math.random()}`);

    const existing = config.wallpapers.find(
      (w) => w.url === url || (publicId && w.publicId === publicId)
    );

    if (existing) {
      existing.name = name;
      if (typeof sizeBytes === 'number' && sizeBytes > 0) {
        existing.sizeBytes = sizeBytes;
      }
      if (setActive) {
        config.activeWallpaperId = existing.id;
      }
    } else {
      const newItem: IWallpaperItem = {
        id: wallpaperId,
        name,
        url,
        isPreset: false,
        publicId: publicId || '',
        mediaType: mediaType === 'video' ? 'video' : 'image',
        sizeBytes: typeof sizeBytes === 'number' && sizeBytes > 0 ? sizeBytes : 0,
      };
      config.wallpapers.push(newItem);
      if (setActive) {
        config.activeWallpaperId = wallpaperId;
      }
    }

    await config.save();
    return NextResponse.json(
      {
        success: true,
        message: `Wallpaper "${name}" saved to database.`,
        data: config,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
