import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ensureDatabaseReady } from '@/config/db';
import { Project } from '@/models/Project';
import { projectSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/projects/:id
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    const item = await Project.findById(id);
    if (!item) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: item });
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/projects/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, projectSchema);
    if (parsed.error) return parsed.error;

    const { id } = await context.params;
    const updated = await Project.findByIdAndUpdate(id, parsed.data, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }
    revalidatePath('/', 'layout');
    revalidatePath('/projects');
    revalidatePath(`/projects/${updated.slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');
    return NextResponse.json({ success: true, message: 'Project updated.', data: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/projects/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id } = await context.params;
    const deleted = await Project.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ success: false, message: 'Project not found.' }, { status: 404 });
    }
    revalidatePath('/', 'layout');
    revalidatePath('/projects');
    revalidatePath(`/projects/${deleted.slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');
    return NextResponse.json({ success: true, message: 'Project deleted.', data: deleted });
  } catch (err) {
    return handleApiError(err);
  }
}
