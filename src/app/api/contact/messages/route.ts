import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { ContactMessage } from '@/models/Contact';
import { contactMessageSchema } from '@/schemas/validation';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/contact/messages — admin inbox
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const messages = await ContactMessage.find().sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: messages });
  } catch (err) {
    return handleApiError(err);
  }
}

// POST /api/contact/messages — public visitor message form
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, contactMessageSchema);
    if (parsed.error) return parsed.error;

    const created = await ContactMessage.create(parsed.data);
    return NextResponse.json(
      {
        success: true,
        message: 'Message transmitted successfully! I will get back to you soon.',
        data: created,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
