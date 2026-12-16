import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Testimonial } from '@/models/Testimonial';
import { testimonialSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PUT /api/testimonials/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, testimonialSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const updated = await Testimonial.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Testimonial not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'Testimonial updated.', data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/testimonials/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await Testimonial.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Testimonial not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'Testimonial deleted.', data: deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
