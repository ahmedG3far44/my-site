import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SkillGroup } from '@/models/SkillGroup';
import { skillGroupSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/skills
export async function GET() {
  try {
    await ensureDatabaseReady();
    const items = await SkillGroup.find().sort({ order: 1, createdAt: 1 });
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/skills
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, skillGroupSchema);
    if (parsed.error) return parsed.error;

    const count = await SkillGroup.countDocuments();
    const created = await SkillGroup.create({
      ...parsed.data,
      order: parsed.data.order ?? count,
    });

    return NextResponse.json(
      { success: true, message: 'Skill group created.', data: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
