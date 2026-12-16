import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Experience } from '@/models/Experience';
import { experienceSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/experiences
export async function GET() {
  try {
    await ensureDatabaseReady();
    const items = await Experience.find().sort({ order: 1, createdAt: -1 });
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/experiences
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, experienceSchema);
    if (parsed.error) return parsed.error;

    const count = await Experience.countDocuments();
    const created = await Experience.create({
      ...parsed.data,
      order: parsed.data.order ?? count,
    });

    return NextResponse.json(
      { success: true, message: 'Experience entry created.', data: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
