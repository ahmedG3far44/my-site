import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { AdminTheme } from '@/models/AdminTheme';
import { adminThemeSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PUT /api/admin-themes/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, adminThemeSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const existing = await AdminTheme.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: 'Admin theme not found.' },
        { status: 404 }
      );
    }

    if (existing.isPreset) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Built-in preset themes cannot be overwritten. Create a custom theme instead.',
        },
        { status: 400 }
      );
    }

    const { name, colors, activate } = parsed.data;

    if (activate) {
      await AdminTheme.updateMany({ _id: { $ne: existing._id } }, { $set: { isActive: false } });
      existing.isActive = true;
    }

    existing.name = name;
    existing.colors = colors;
    await existing.save();

    const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
    const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

    return NextResponse.json({
      success: true,
      message: `Theme "${name}" updated.`,
      data: {
        theme: existing,
        themes,
        activeTheme,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/admin-themes/:id
export async function DELETE(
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

    if (target.isPreset) {
      return NextResponse.json(
        { success: false, message: 'Built-in preset themes cannot be deleted.' },
        { status: 400 }
      );
    }

    const wasActive = target.isActive;
    await target.deleteOne();

    if (wasActive) {
      const fallback = await AdminTheme.findOne({ isPreset: true }).sort({ createdAt: 1 });
      if (fallback) {
        fallback.isActive = true;
        await fallback.save();
      }
    }

    const themes = await AdminTheme.find().sort({ isPreset: -1, createdAt: 1 });
    const activeTheme = themes.find((t) => t.isActive) || themes[0] || null;

    return NextResponse.json({
      success: true,
      message: `Deleted theme "${target.name}".`,
      data: {
        themes,
        activeTheme,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
