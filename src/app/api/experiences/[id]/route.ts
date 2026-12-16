import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Experience } from '@/models/Experience';
import { experienceSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PUT /api/experiences/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, experienceSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const updated = await Experience.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Experience entry not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      message: 'Experience entry updated.',
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/experiences/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await Experience.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Experience entry not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      message: 'Experience entry deleted.',
      data: deleted,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
