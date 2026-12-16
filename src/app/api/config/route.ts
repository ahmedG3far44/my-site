import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { siteConfigSchema } from '@/schemas/validation';
import { ensureUniqueWallpaperIds } from '@/lib/wallpaper';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/config
export async function GET() {
  try {
    await ensureDatabaseReady();
    const config = await SiteConfig.findOne();
    await ensureUniqueWallpaperIds(config);
    return NextResponse.json(
      { success: true, data: config },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/config
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, siteConfigSchema);
    if (parsed.error) return parsed.error;

    const updated = await SiteConfig.findOneAndUpdate({}, parsed.data, {
      new: true,
      upsert: true,
      runValidators: true,
    });
    await ensureUniqueWallpaperIds(updated);

    return NextResponse.json({
      success: true,
      message: 'Site configuration updated.',
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
