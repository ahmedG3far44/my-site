import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Education } from '@/models/Education';
import { educationSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/education
export async function GET() {
  try {
    await ensureDatabaseReady();
    const items = await Education.find().sort({ order: 1, createdAt: -1 });
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/education
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, educationSchema);
    if (parsed.error) return parsed.error;

    const count = await Education.countDocuments();
    const created = await Education.create({
      ...parsed.data,
      order: parsed.data.order ?? count,
    });

    return NextResponse.json(
      { success: true, message: 'Education entry created.', data: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
