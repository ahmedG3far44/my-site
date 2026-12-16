import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { TestimonialInvite } from '@/models/TestimonialInvite';
import { testimonialInviteCreateSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/testimonials/invites
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const invites = await TestimonialInvite.find().sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: invites });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/testimonials/invites
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, testimonialInviteCreateSchema);
    if (parsed.error) return parsed.error;

    const { label, maxUses } = parsed.data;
    const token = crypto.randomBytes(10).toString('hex');
    const created = await TestimonialInvite.create({
      token,
      label: label || 'Client / Manager Invite',
      maxUses: typeof maxUses === 'number' ? maxUses : 1,
      active: true,
      usedCount: 0,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Shareable testimonial link generated.',
        data: created,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
