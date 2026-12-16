import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { authenticateRequest, handleApiError } from '@/lib/api';
import { deleteUploadedAsset } from '@/utils/mediaCleanup';

// DELETE /api/config/wallpapers/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const targetId = String(id || '');

    const config = await SiteConfig.findOne();
    if (!config) {
      return NextResponse.json(
        { success: false, message: 'Site configuration not found.' },
        { status: 404 }
      );
    }

    await ensureUniqueWallpaperIds(config);

    const target = config.wallpapers.find((w) => w.id === targetId);
    if (!target) {
      return NextResponse.json(
        { success: false, message: 'Wallpaper not found.' },
        { status: 404 }
      );
    }

    if (target.isPreset) {
      return NextResponse.json(
        { success: false, message: 'Built-in preset wallpapers cannot be deleted.' },
        { status: 400 }
      );
    }

    config.wallpapers = config.wallpapers.filter((w) => w.id !== targetId);
    if (config.activeWallpaperId === targetId) {
      config.activeWallpaperId = config.wallpapers[0]?.id || 'preset-aurora';
    }

    await config.save();

    await deleteUploadedAsset({
      publicId: target.publicId,
      url: target.url,
      resourceType: target.mediaType === 'video' ? 'video' : 'image',
    }).catch(() => undefined);

    return NextResponse.json({
      success: true,
      message: `Wallpaper "${target.name}" removed.`,
      data: config,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
