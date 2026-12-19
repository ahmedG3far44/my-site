import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ensureDatabaseReady } from '@/config/db';
import { Project } from '@/models/Project';
import { projectSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/projects
export async function GET() {
  try {
    await ensureDatabaseReady();
    const items = await Project.find().sort({ order: 1, createdAt: -1 });
    return NextResponse.json({ success: true, data: items });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/projects
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, projectSchema);
    if (parsed.error) return parsed.error;

    const count = await Project.countDocuments();
    const created = await Project.create({
      ...parsed.data,
      order: parsed.data.order ?? count,
    });

    revalidatePath('/', 'layout');
    revalidatePath('/projects');
    revalidatePath(`/projects/${created.slug}`);
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');

    return NextResponse.json(
      { success: true, message: 'Project created.', data: created },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
