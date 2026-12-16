import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import {
  buildAdminPricingSettings,
  resetGlobalPricingSettings,
} from '@/services/pricingEngine.service';
import { authenticateRequest, handleApiError } from '@/lib/api';

// POST /api/pricing/settings/reset
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const updated = await resetGlobalPricingSettings({
      adminId: auth.user.sub || '',
      name: auth.user.name || 'Admin',
      email: auth.user.email || '',
    });

    return NextResponse.json({
      success: true,
      message:
        'Pricing configuration restored to default values ($8/hr USD, 6 hrs/day, 5 days/week).',
      data: buildAdminPricingSettings(updated),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
