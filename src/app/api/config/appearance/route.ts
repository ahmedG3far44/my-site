import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { appearancePatchSchema } from '@/schemas/validation';
import { ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PATCH /api/config/appearance — Live-sync Theme, Dock, Top Bar & Active Wallpaper
export async function PATCH(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, appearancePatchSchema);
    if (parsed.error) return parsed.error;

    const config = await SiteConfig.findOne();
    if (!config) {
      return NextResponse.json(
        { success: false, message: 'Site configuration not found.' },
        { status: 404 }
      );
    }

    await ensureUniqueWallpaperIds(config);

    const plainConfig = config.toObject();

    if (parsed.data.theme) {
      config.theme = { ...plainConfig.theme, ...parsed.data.theme };
      config.markModified('theme');
    }
    if (parsed.data.dock) {
      config.dock = { ...plainConfig.dock, ...parsed.data.dock };
      config.markModified('dock');
    }
    if (parsed.data.topBar) {
      config.topBar = { ...plainConfig.topBar, ...parsed.data.topBar };
      config.markModified('topBar');
    }
    if (parsed.data.activeWallpaperId) {
      const exists = config.wallpapers.some((w) => w.id === parsed.data.activeWallpaperId);
      if (!exists) {
        return NextResponse.json(
          {
            success: false,
            code: 'INVALID_WALLPAPER_ID',
            message: 'Selected wallpaper does not exist in your library.',
          },
          { status: 400 }
        );
      }
      config.activeWallpaperId = parsed.data.activeWallpaperId;
    }

    await config.save();
    return NextResponse.json({
      success: true,
      message: 'Appearance settings synced.',
      data: config,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
