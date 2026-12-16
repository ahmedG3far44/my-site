import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Education } from '@/models/Education';
import { reorderSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PATCH /api/education/reorder
export async function PATCH(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, reorderSchema);
    if (parsed.error) return parsed.error;

    const { ids } = parsed.data;
    await Promise.all(ids.map((id, index) => Education.findByIdAndUpdate(id, { order: index })));
    const items = await Education.find().sort({ order: 1, createdAt: -1 });

    return NextResponse.json({
      success: true,
      message: 'Education entries reordered.',
      data: items,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
