import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { ensureDatabaseReady } from '@/config/db';
import { ContactInfo } from '@/models/Contact';
import { contactInfoSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/contact — public contact details
export async function GET() {
  try {
    await ensureDatabaseReady();
    const info = await ContactInfo.findOne();
    return NextResponse.json({ success: true, data: info });
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/contact — update contact details (admin)
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, contactInfoSchema);
    if (parsed.error) return parsed.error;

    const updated = await ContactInfo.findOneAndUpdate({}, parsed.data, {
      new: true,
      upsert: true,
      runValidators: true,
    });
    revalidatePath('/', 'layout');
    revalidatePath('/llms.txt');
    revalidatePath('/llms-full.txt');

    return NextResponse.json({
      success: true,
      message: 'Contact information updated.',
      data: updated,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
