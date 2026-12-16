import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { getOrCreatePricingConfig } from '@/services/pricingEngine.service';
import {
  getExchangeRateAdminStatus,
  getExchangeRates,
} from '@/services/exchangeRate.service';
import { authenticateRequest, handleApiError } from '@/lib/api';

// POST /api/pricing/rates/refresh
export async function POST(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const config = await getOrCreatePricingConfig();
    const { snapshot, error } = await getExchangeRates(config.cacheDurationHours, {
      forceRefresh: true,
    });

    const trackedCurrencies = config.currencies.map((c) => c.code);
    const exchangeRateStatus = await getExchangeRateAdminStatus(
      config.cacheDurationHours,
      trackedCurrencies
    );

    if (error) {
      return NextResponse.json(
        {
          success: Boolean(snapshot),
          message: snapshot
            ? `Live refresh failed (${error}). Continuing with latest valid cached rates.`
            : `Live refresh failed (${error}) and no valid cached rates are available.`,
          data: {
            exchangeRateStatus,
          },
        },
        { status: snapshot ? 200 : 503 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Exchange rates refreshed from live provider.',
      data: {
        exchangeRateStatus,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
