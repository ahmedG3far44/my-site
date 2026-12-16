import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { Quotation } from '@/models/Quotation';
import { buildPublicTrackingPayload } from '@/lib/quotations';
import { handleApiError } from '@/lib/api';

// GET /api/quotations/track/:referenceCode
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ referenceCode: string }> }
) {
  try {
    await ensureDatabaseReady();

    const { referenceCode } = await context.params;
    const normalizedRef = String(referenceCode || '')
      .trim()
      .toUpperCase();

    if (!normalizedRef || normalizedRef.length < 4 || normalizedRef.length > 40) {
      return NextResponse.json(
        {
          success: false,
          code: 'INVALID_REFERENCE_CODE',
          message: 'Please enter a valid project reference ID (e.g. QT-2026-XXXXXX).',
        },
        { status: 400 }
      );
    }

    const quotation = await Quotation.findOne({ referenceCode: normalizedRef });
    if (!quotation) {
      return NextResponse.json(
        {
          success: false,
          code: 'QUOTATION_NOT_FOUND',
          message: `No submitted project found with reference ID "${normalizedRef}". Please double-check your code and try again.`,
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: buildPublicTrackingPayload(quotation),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
