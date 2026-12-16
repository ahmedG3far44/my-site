import { NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { AdminTheme } from '@/models/AdminTheme';
import { handleApiError } from '@/lib/api';

// GET /api/admin-themes/active — Public read-only active admin theme colors
export async function GET() {
  try {
    await ensureDatabaseReady();

    const activeTheme =
      (await AdminTheme.findOne({ isActive: true }).select('name colors isActive isPreset')) ||
      (await AdminTheme.findOne()
        .sort({ isPreset: -1, createdAt: 1 })
        .select('name colors isActive isPreset'));

    return NextResponse.json(
      {
        success: true,
        data: {
          activeTheme: activeTheme || null,
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
