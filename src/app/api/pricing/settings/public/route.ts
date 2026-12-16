import { NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import {
  buildPublicPricingSettings,
  getOrCreatePricingConfig,
} from '@/services/pricingEngine.service';
import { handleApiError } from '@/lib/api';

// GET /api/pricing/settings/public
export async function GET() {
  try {
    await ensureDatabaseReady();
    const config = await getOrCreatePricingConfig();
    return NextResponse.json(
      {
        success: true,
        data: buildPublicPricingSettings(config),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
