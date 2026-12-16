import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { AdminTheme } from '@/models/AdminTheme';
import { authenticateRequest, handleApiError } from '@/lib/api';

// PATCH /api/admin-themes/:id/activate
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const target = await AdminTheme.findById(id);
    if (!target) {
      return NextResponse.json(
        { success: false, message: 'Admin theme not found.' },
        { status: 404 }
      );
    }

    await AdminTheme.updateMany({}, { $set: { isActive: false } });
    target.isActive = true;
    await target.save();

    const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });

    return NextResponse.json({
      success: true,
      message: `Switched admin theme to "${target.name}".`,
      data: {
        themes,
        activeTheme: target,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
