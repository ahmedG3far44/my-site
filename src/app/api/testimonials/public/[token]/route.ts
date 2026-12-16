import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Testimonial } from '@/models/Testimonial';
import { TestimonialInvite } from '@/models/TestimonialInvite';
import { testimonialSchema } from '@/schemas/validation';
import { handleApiError, parseAndValidate } from '@/lib/api';

// POST /api/testimonials/public/:token — Public testimonial submission (no auth required)
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, testimonialSchema);
    if (parsed.error) return parsed.error;

    const { token } = await context.params;
    const invite = await TestimonialInvite.findOne({ token });
    if (!invite) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_INVITE',
          message: 'This invitation link is invalid or has been removed.',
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
          message: 'This invitation link has already been used.',
        },
        { status: 410 }
      );
    }

    const count = await Testimonial.countDocuments();
    const created = await Testimonial.create({
      ...parsed.data,
      order: count,
      inviteToken: invite.token,
    });

    invite.usedCount += 1;
    if (invite.maxUses > 0 && invite.usedCount >= invite.maxUses) {
      invite.active = false;
    }
    await invite.save();

    return NextResponse.json(
      {
        success: true,
        message:
          'Thank you! Your testimonial has been submitted successfully. You can safely close this tab now.',
        data: created,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
