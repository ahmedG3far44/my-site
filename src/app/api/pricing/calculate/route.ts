import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { calculateQuoteSchema } from '@/schemas/validation';
import { calculateRegionalQuotation } from '@/services/pricingEngine.service';
import { handleApiError, parseAndValidate } from '@/lib/api';

// POST /api/pricing/calculate
export async function POST(req: NextRequest) {
  try {
    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, calculateQuoteSchema);
    if (parsed.error) return parsed.error;

    const calculation = await calculateRegionalQuotation(parsed.data);
    return NextResponse.json(
      {
        success: true,
        data: calculation,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
