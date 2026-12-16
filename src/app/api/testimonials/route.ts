import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Testimonial } from '@/models/Testimonial';
import { testimonialSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/testimonials
export async function GET() {
  try {
    await ensureDatabaseReady();
    const items = await Testimonial.find().sort({ order: 1, createdAt: -1 });
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/testimonials
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, testimonialSchema);
    if (parsed.error) return parsed.error;

    const count = await Testimonial.countDocuments();
    const created = await Testimonial.create({
      ...parsed.data,
      order: parsed.data.order ?? count,
    });

    return NextResponse.json(
      { success: true, message: 'Testimonial created.', data: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
