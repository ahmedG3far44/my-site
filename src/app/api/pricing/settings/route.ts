import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { pricingSettingsUpdateSchema } from '@/schemas/validation';
import {
  buildAdminPricingSettings,
  getOrCreatePricingConfig,
  updateGlobalPricingSettings,
} from '@/services/pricingEngine.service';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/pricing/settings
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const config = await getOrCreatePricingConfig();
    return NextResponse.json({
      success: true,
      data: buildAdminPricingSettings(config),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/pricing/settings
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, pricingSettingsUpdateSchema);
    if (parsed.error) return parsed.error;

    const updated = await updateGlobalPricingSettings(parsed.data, {
      adminId: auth.user.sub || '',
      name: auth.user.name || 'Admin',
      email: auth.user.email || '',
    });

    return NextResponse.json({
      success: true,
      message: `Pricing configuration updated. Active hourly rate is now $${updated.baseHourlyRateUsd}/hr USD.`,
      data: buildAdminPricingSettings(updated),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
