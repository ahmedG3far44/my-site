import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Experience } from '@/models/Experience';
import { reorderSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PATCH /api/experiences/reorder
export async function PATCH(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, reorderSchema);
    if (parsed.error) return parsed.error;

    const { ids } = parsed.data;
    await Promise.all(ids.map((id, index) => Experience.findByIdAndUpdate(id, { order: index })));
    const items = await Experience.find().sort({ order: 1, createdAt: -1 });

    return NextResponse.json({
      success: true,
      message: 'Experience entries reordered.',
      data: items,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
