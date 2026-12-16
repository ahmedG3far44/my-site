import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { ContactMessage } from '@/models/Contact';
import { authenticateRequest, handleApiError, parseJsonBody } from '@/lib/api';

// PATCH /api/contact/messages/:id/read — toggle read state
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const body = (await parseJsonBody(req)) as { read?: unknown } | null;
    const read = typeof body?.read === 'boolean' ? body.read : true;

    const updated = await ContactMessage.findByIdAndUpdate(id, { read }, { new: true });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Message not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
