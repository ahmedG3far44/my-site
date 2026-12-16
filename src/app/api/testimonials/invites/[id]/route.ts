import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { TestimonialInvite } from '@/models/TestimonialInvite';
import { authenticateRequest, handleApiError } from '@/lib/api';

// DELETE /api/testimonials/invites/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await TestimonialInvite.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Invite link not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'Invite link removed.' });
  } catch (err) {
    return handleApiError(err);
  }
}
