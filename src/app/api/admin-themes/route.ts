import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { AdminTheme } from '@/models/AdminTheme';
import { adminThemeSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/admin-themes
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
    const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

    return NextResponse.json({
      success: true,
      data: {
        themes,
        activeTheme,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/admin-themes
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, adminThemeSchema);
    if (parsed.error) return parsed.error;

    const { name, colors, activate } = parsed.data;

    if (activate) {
      await AdminTheme.updateMany({}, { $set: { isActive: false } });
    }

    const created = await AdminTheme.create({
      name,
      colors,
      isPreset: false,
      isActive: Boolean(activate),
    });

    const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
    const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

    return NextResponse.json(
      {
        success: true,
        message: `Theme "${name}" saved to database.`,
        data: {
          theme: created,
          themes,
          activeTheme,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
