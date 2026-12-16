import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { About } from '@/models/About';
import { customToolSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';
import { deleteUploadedAsset } from '@/utils/mediaCleanup';

// PUT /api/about/custom-tools/:id
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, customToolSchema);
    if (parsed.error) return parsed.error;

    const { id: toolId } = await context.params;
    const about = await About.findOne();
    if (!about) {
      return NextResponse.json(
        { success: false, message: 'About document not found.' },
        { status: 404 }
      );
    }

    const idx = (about.customTools || []).findIndex((t) => t.id === toolId);
    if (idx === -1) {
      return NextResponse.json(
        { success: false, message: 'Custom tool not found.' },
        { status: 404 }
      );
    }

    const existing = about.customTools[idx];
    const { name, logoUrl = '', logoPublicId = '', visible = true } = parsed.data;

    const logoChanged = existing.logoUrl && existing.logoUrl !== logoUrl;
    if (logoChanged) {
      await deleteUploadedAsset({
        publicId: existing.logoPublicId,
        url: existing.logoUrl,
        resourceType: 'image',
      });
    }

    about.customTools[idx] = {
      id: existing.id,
      name,
      logoUrl,
      logoPublicId: logoUrl ? logoPublicId || (logoChanged ? '' : existing.logoPublicId) : '',
      visible,
    };

    await about.save();

    return NextResponse.json({
      success: true,
      message: `Updated custom tool "${name}".`,
      data: about,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// DELETE /api/about/custom-tools/:id
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const { id: toolId } = await context.params;
    const about = await About.findOne();
    if (!about) {
      return NextResponse.json(
        { success: false, message: 'About document not found.' },
        { status: 404 }
      );
    }

    const target = (about.customTools || []).find((t) => t.id === toolId);
    if (!target) {
      return NextResponse.json(
        { success: false, message: 'Custom tool not found.' },
        { status: 404 }
      );
    }

    let deletedAsset = false;
    if (target.logoUrl || target.logoPublicId) {
      deletedAsset = await deleteUploadedAsset({
        publicId: target.logoPublicId,
        url: target.logoUrl,
        resourceType: 'image',
      });
    }

    about.customTools = about.customTools.filter((t) => t.id !== toolId);
    await about.save();

    return NextResponse.json({
      success: true,
      message: `Deleted "${target.name}"${deletedAsset ? ' and removed uploaded logo' : ''}.`,
      deletedAsset,
      data: about,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
