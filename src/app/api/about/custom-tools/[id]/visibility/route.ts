import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { About } from '@/models/About';
import { authenticateRequest, handleApiError, parseJsonBody } from '@/lib/api';

// PATCH /api/about/custom-tools/:id/visibility
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id: toolId } = await context.params;
    const body = (await parseJsonBody(req)) as { visible?: unknown } | null;

    const about = await About.findOne();
    if (!about) {
      return NextResponse.json(
        { success: false, message: 'About document not found.' },
        { status: 404 }
      );
    }

    const idx = (about.customTools || []).findIndex((t) => t.id === toolId);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, message: 'Custom tool not found.' },
        { status: 404 }
      );
    }

    const nextVisible =
      typeof body?.visible === 'boolean' ? body.visible : !about.customTools[idx].visible;
    about.customTools[idx].visible = nextVisible;
    await about.save();

    return NextResponse.json({
      success: true,
      message: `"${about.customTools[idx].name}" is now ${nextVisible ? 'visible' : 'hidden'}.`,
      data: about,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
