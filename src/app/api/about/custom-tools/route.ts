import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { About } from '@/models/About';
import { customToolSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// POST /api/about/custom-tools
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, customToolSchema);
    if (parsed.error) return parsed.error;

    const { name, logoUrl = '', logoPublicId = '', visible = true } = parsed.data;
    const newTool = {
      id: `tool-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      logoUrl,
      logoPublicId,
      visible,
    };

    const updated = await About.findOneAndUpdate(
      {},
      { $push: { customTools: newTool } },
      { new: true }
    );

    return NextResponse.json(
      {
        success: true,
        message: `Added custom tool "${name}".`,
        data: updated,
        tool: newTool,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
