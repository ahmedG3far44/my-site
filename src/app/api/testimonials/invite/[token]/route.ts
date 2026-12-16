import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { TestimonialInvite } from '@/models/TestimonialInvite';
import { About } from '@/models/About';
import { handleApiError } from '@/lib/api';

// GET /api/testimonials/invite/:token — Check invite validity & get owner info
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { token } = await context.params;

    const invite = await TestimonialInvite.findOne({ token }).lean();
    if (!invite) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INVITE',
          message: 'This testimonial invitation link is invalid or has been removed.',
        },
        { status: 404 }
      );
    }

    const exhausted = invite.maxUses > 0 && invite.usedCount >= invite.maxUses;
    if (!invite.active || exhausted) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVITE_EXHAUSTED',
          message: 'This testimonial link has already been used or closed.',
        },
        { status: 410 }
      );
    }

    const about = await About.findOne().lean();

    return NextResponse.json({
      success: true,
      data: {
        token: invite.token,
        label: invite.label,
        ownerName: about?.fullName || 'Portfolio Owner',
        ownerTitle: about?.jobTitle || 'Software Engineer',
        ownerAvatar: about?.avatarUrl || '',
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
