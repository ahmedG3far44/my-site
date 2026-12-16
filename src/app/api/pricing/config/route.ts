import { NextRequest, NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import { PricingConfig } from '@/models/PricingConfig';
import { pricingConfigUpdateSchema } from '@/schemas/validation';
import { getOrCreatePricingConfig, roundUsd } from '@/services/pricingEngine.service';
import { getExchangeRateAdminStatus } from '@/services/exchangeRate.service';
import { authenticateRequest, handleApiError, parseAndValidate } from '@/lib/api';

// GET /api/pricing/config
export async function GET(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const config = await getOrCreatePricingConfig();
    const trackedCurrencies = config.currencies.map((c) => c.code);
    const exchangeRateStatus = await getExchangeRateAdminStatus(
      config.cacheDurationHours,
      trackedCurrencies
    );

    return NextResponse.json({
      success: true,
      data: {
        config,
        exchangeRateStatus,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

// PUT /api/pricing/config
export async function PUT(req: NextRequest) {
  try {
    const auth = authenticateRequest(req, ['admin']);
    if (auth.error) return auth.error;

    await ensureDatabaseReady();

    const parsed = await parseAndValidate(req, pricingConfigUpdateSchema);
    if (parsed.error) return parsed.error;

    const existing = await getOrCreatePricingConfig();
    const body = parsed.data;

    const nextBaseHourlyRate =
      typeof body.baseHourlyRateUsd === 'number'
        ? roundUsd(body.baseHourlyRateUsd)
        : existing.baseHourlyRateUsd;
    const nextHoursPerDay =
      typeof body.productiveHoursPerDay === 'number'
        ? body.productiveHoursPerDay
        : existing.productiveHoursPerDay;
    const nextDaysPerWeek =
      typeof body.workingDaysPerWeek === 'number'
        ? body.workingDaysPerWeek
        : existing.workingDaysPerWeek;

    const rateOrScheduleChanged =
      nextBaseHourlyRate !== existing.baseHourlyRateUsd ||
      nextHoursPerDay !== existing.productiveHoursPerDay ||
      nextDaysPerWeek !== existing.workingDaysPerWeek;

    const updateFields: Record<string, unknown> = {
      ...body,
      singletonKey: 'global',
      baseCurrency: 'USD',
      baseHourlyRateUsd: nextBaseHourlyRate,
      productiveHoursPerDay: nextHoursPerDay,
      workingDaysPerWeek: nextDaysPerWeek,
    };

    if (rateOrScheduleChanged) {
      updateFields.pricingSettingsUpdatedAt = new Date();
      updateFields.lastUpdatedBy = {
        adminId: auth.user.sub || '',
        name: auth.user.name || 'Admin',
        email: auth.user.email || '',
      };
    }

    const updated = await PricingConfig.findOneAndUpdate(
      { singletonKey: 'global' },
      { $set: updateFields },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updated) {
      return NextResponse.json(
        {
          success: false,
          code: 'PRICING_CONFIG_NOT_FOUND',
          message: 'Global pricing configuration could not be updated.',
        },
        { status: 500 }
      );
    }

    const trackedCurrencies = updated.currencies.map((c) => c.code);
    const exchangeRateStatus = await getExchangeRateAdminStatus(
      updated.cacheDurationHours,
      trackedCurrencies
    );

    return NextResponse.json({
      success: true,
      message: 'Pricing configuration & currency rules updated.',
      data: {
        config: updated,
        exchangeRateStatus,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
