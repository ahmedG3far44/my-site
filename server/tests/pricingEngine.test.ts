import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRegionalQuotation,
  calculateTimelineFromHours,
  calculateUsdFromHours,
  DEFAULT_PRICING_CONFIG,
  DEFAULT_PRICING_SETTINGS,
  PricingEngineError,
} from '../src/services/pricingEngine.service';
import { pricingSettingsUpdateSchema } from '../src/schemas/validation';
import { IPricingConfig } from '../src/models/PricingConfig';
import { ExchangeRateSnapshot } from '../src/services/exchangeRate.service';

function makeMockConfig(overrides: Partial<IPricingConfig> = {}): IPricingConfig {
  return {
    ...DEFAULT_PRICING_CONFIG,
    projectTypes: DEFAULT_PRICING_CONFIG.projectTypes.map((p) => ({ ...p })),
    features: DEFAULT_PRICING_CONFIG.features.map((f) => ({ ...f })),
    integrations: DEFAULT_PRICING_CONFIG.integrations.map((i) => ({ ...i })),
    complexityLevels: DEFAULT_PRICING_CONFIG.complexityLevels.map((c) => ({ ...c })),
    scaleLevels: DEFAULT_PRICING_CONFIG.scaleLevels.map((s) => ({ ...s })),
    extraServices: DEFAULT_PRICING_CONFIG.extraServices.map((e) => ({ ...e })),
    currencies: DEFAULT_PRICING_CONFIG.currencies.map((c) => ({ ...c })),
    countries: DEFAULT_PRICING_CONFIG.countries.map((c) => ({ ...c })),
    pricingSettingsUpdatedAt: new Date('2026-12-14T10:00:00.000Z'),
    createdAt: new Date('2026-12-14T10:00:00.000Z'),
    updatedAt: new Date('2026-12-14T10:00:00.000Z'),
    ...overrides,
  } as IPricingConfig;
}

function makeMockExchangeFetcher(rates: Record<string, number>) {
  return async (): Promise<{ snapshot: ExchangeRateSnapshot }> => ({
    snapshot: {
      baseCurrency: 'USD',
      rates: { USD: 1, ...rates },
      provider: 'test-mock-provider',
      fetchedAt: new Date('2026-12-14T12:00:00.000Z'),
      providerUpdatedAt: 'Mon, 14 Dec 2026 12:00:00 +0000',
      isStale: false,
      staleWarning: '',
      cacheExpiresAt: new Date('2026-12-15T00:00:00.000Z'),
      lastError: '',
    },
  });
}

describe('Dynamic Hourly Rate Pricing Engine', () => {
  it('defines required initial default pricing settings ($8/hr, USD, 6h/day, 5d/week)', () => {
    assert.equal(DEFAULT_PRICING_SETTINGS.baseHourlyRateUsd, 8);
    assert.equal(DEFAULT_PRICING_SETTINGS.baseCurrency, 'USD');
    assert.equal(DEFAULT_PRICING_SETTINGS.productiveHoursPerDay, 6);
    assert.equal(DEFAULT_PRICING_SETTINGS.workingDaysPerWeek, 5);
  });

  it('computes Project Price (USD) = Estimated Development Hours × Active Admin Hourly Rate', () => {
    assert.equal(calculateUsdFromHours(100, 8), 800);
    assert.equal(calculateUsdFromHours(100, 10), 1000);
    assert.equal(calculateUsdFromHours(100, 15), 1500);
    assert.equal(calculateUsdFromHours(100, 20), 2000);
    assert.equal(calculateUsdFromHours(75, 12.5), 937.5);
  });

  it('throws when active hourly rate is zero, negative, or non-finite (no hardcoded fallback)', () => {
    assert.throws(() => calculateUsdFromHours(100, 0), PricingEngineError);
    assert.throws(() => calculateUsdFromHours(100, -8), PricingEngineError);
    assert.throws(() => calculateUsdFromHours(100, Number.NaN), PricingEngineError);
    assert.throws(() => calculateUsdFromHours(100, Number.POSITIVE_INFINITY), PricingEngineError);
  });

  it('calculates ceiled whole working days and weeks from estimated hours using schedule settings', () => {
    const timeline = calculateTimelineFromHours(120, 6, 5);
    assert.equal(timeline.estimatedWorkingDays, 20);
    assert.equal(timeline.estimatedWeeks, 4);

    const customTimeline = calculateTimelineFromHours(120, 8, 5);
    assert.equal(customTimeline.estimatedWorkingDays, 15);
    assert.equal(customTimeline.estimatedWeeks, 3);

    // Fractional days are always ceiled up to the next whole day (e.g. 4.17 -> 5, 3.17 -> 4)
    const fractionalFive = calculateTimelineFromHours(25, 6, 5);
    assert.equal(fractionalFive.estimatedWorkingDays, 5);
    assert.equal(fractionalFive.estimatedWeeks, 1);

    const fractionalFour = calculateTimelineFromHours(19, 6, 5);
    assert.equal(fractionalFour.estimatedWorkingDays, 4);
    assert.equal(fractionalFour.estimatedWeeks, 0.8);

    const exactZero = calculateTimelineFromHours(0, 6, 5);
    assert.equal(exactZero.estimatedWorkingDays, 0);
    assert.equal(exactZero.estimatedWeeks, 0);
  });

  it('never alters estimated development hours when the hourly rate changes', async () => {
    // 84 (ecommerce-store) + 6 (email-whatsapp) + 10 (payment-gateway) = 100 total estimated hours
    const input = {
      countryCode: 'OTHER',
      projectTypeId: 'ecommerce-store',
      featureIds: [],
      integrationIds: ['email-whatsapp', 'payment-gateway'],
      complexityId: 'standard',
      scaleId: 'mvp',
      extraServiceIds: [],
    };

    const rateTests = [
      { rate: 8, expectedUsd: 800 },
      { rate: 10, expectedUsd: 1000 },
      { rate: 15, expectedUsd: 1500 },
      { rate: 20, expectedUsd: 2000 },
    ];

    for (const { rate, expectedUsd } of rateTests) {
      const result = await calculateRegionalQuotation(input, {
        configOverride: makeMockConfig({ baseHourlyRateUsd: rate }),
      });

      assert.equal(result.effortEstimate.totalEstimatedHours, 100);
      assert.equal(result.effortEstimate.baseHours, 84);
      assert.equal(result.effortEstimate.integrationsHours, 16);
      assert.equal(result.pricingSnapshot.hourlyRateUsd, rate);
      assert.equal(result.usdBreakdown.subtotalUsd, expectedUsd);
      assert.equal(result.conversion.finalPrice, expectedUsd);
    }
  });

  it('performs regional currency conversion and Egypt discount AFTER computing USD from active hourly rate', async () => {
    // 84 (ecommerce-store) + 6 (email-whatsapp) + 10 (payment-gateway) = 100 hours
    const input = {
      countryCode: 'EG',
      projectTypeId: 'ecommerce-store',
      featureIds: [],
      integrationIds: ['email-whatsapp', 'payment-gateway'],
      complexityId: 'standard',
      scaleId: 'mvp',
      extraServiceIds: [],
    };

    const getExchangeRatesFn = makeMockExchangeFetcher({ EGP: 50, SAR: 3.75 });

    // At $8/hr -> $800 USD -> 40,000 EGP -> 25% Egypt discount -> 30,000 EGP
    const atDefaultRate = await calculateRegionalQuotation(input, {
      configOverride: makeMockConfig({ baseHourlyRateUsd: 8 }),
      getExchangeRatesFn,
    });
    assert.equal(atDefaultRate.effortEstimate.totalEstimatedHours, 100);
    assert.equal(atDefaultRate.usdBreakdown.subtotalUsd, 800);
    assert.equal(atDefaultRate.conversion.convertedPrice, 40000);
    assert.equal(atDefaultRate.conversion.regionalDiscountApplied, true);
    assert.equal(atDefaultRate.conversion.regionalDiscountAmount, 10000);
    assert.equal(atDefaultRate.conversion.finalPrice, 30000);

    // At $15/hr -> $1,500 USD -> 75,000 EGP -> 25% Egypt discount -> 56,250 EGP
    const atUpdatedRate = await calculateRegionalQuotation(input, {
      configOverride: makeMockConfig({ baseHourlyRateUsd: 15 }),
      getExchangeRatesFn,
    });
    assert.equal(atUpdatedRate.effortEstimate.totalEstimatedHours, 100);
    assert.equal(atUpdatedRate.usdBreakdown.subtotalUsd, 1500);
    assert.equal(atUpdatedRate.conversion.convertedPrice, 75000);
    assert.equal(atUpdatedRate.conversion.regionalDiscountAmount, 18750);
    assert.equal(atUpdatedRate.conversion.finalPrice, 56250);

    // GCC (Saudi Arabia): $15/hr -> $1,500 USD -> 5,625 SAR -> rounded to nearest 10 = 5,630 SAR, 0% regional discount
    const gccResult = await calculateRegionalQuotation(
      { ...input, countryCode: 'SA' },
      {
        configOverride: makeMockConfig({ baseHourlyRateUsd: 15 }),
        getExchangeRatesFn,
      }
    );
    assert.equal(gccResult.usdBreakdown.subtotalUsd, 1500);
    assert.equal(gccResult.conversion.regionalDiscountApplied, false);
    assert.equal(gccResult.conversion.convertedPrice, 5625);
    assert.equal(gccResult.conversion.finalPrice, 5630);
  });

  it('validates pricing settings strictly via Zod schema', () => {
    // Valid update
    const valid = pricingSettingsUpdateSchema.safeParse({
      baseHourlyRateUsd: 12.5,
      baseCurrency: 'USD',
      productiveHoursPerDay: 6,
      workingDaysPerWeek: 5,
    });
    assert.equal(valid.success, true);

    // Reject zero hourly rate
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: 0,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }).success,
      false
    );

    // Reject negative hourly rate
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: -15,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }).success,
      false
    );

    // Reject non-numeric hourly rate
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: 'twenty',
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }).success,
      false
    );

    // Reject invalid currency or out-of-range schedule values
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: 10,
        baseCurrency: 'EGP',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 5,
      }).success,
      false
    );
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: 10,
        baseCurrency: 'USD',
        productiveHoursPerDay: 0,
        workingDaysPerWeek: 5,
      }).success,
      false
    );
    assert.equal(
      pricingSettingsUpdateSchema.safeParse({
        baseHourlyRateUsd: 10,
        baseCurrency: 'USD',
        productiveHoursPerDay: 6,
        workingDaysPerWeek: 8,
      }).success,
      false
    );
  });
});
