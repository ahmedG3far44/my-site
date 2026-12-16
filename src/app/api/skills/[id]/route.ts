import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { SkillGroup } from '@/models/SkillGroup';
import { skillGroupSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// PUT /api/skills/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, skillGroupSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const updated = await SkillGroup.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Skill group not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'Skill group updated.', data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/skills/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await SkillGroup.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'Skill group not found.' },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: 'Skill group deleted.', data: deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
