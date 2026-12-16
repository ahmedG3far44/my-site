import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { ContactMessage } from '@/models/Contact';
import { authenticateRequest, handleApiError } from '@/lib/api';

// DELETE /api/contact/messages/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await ContactMessage.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Message not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'Message deleted.' });
  } catch (err) {
    return handleApiError(err);
  }
}
