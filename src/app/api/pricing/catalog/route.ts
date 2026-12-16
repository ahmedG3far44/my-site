import { NextResponse } from 'next/server';
import { ensureDatabaseReady } from '@/config/db';
import {
  buildPublicPricingSettings,
  enrichCatalogItemWithDynamicPrice,
  getOrCreatePricingConfig,
} from '@/services/pricingEngine.service';
import { getExchangeRates } from '@/services/exchangeRate.service';
import { handleApiError } from '@/lib/api';

// GET /api/pricing/catalog
export async function GET() {
  try {
    await ensureDatabaseReady();

    const config = await getOrCreatePricingConfig();
    const activeHourlyRateUsd = config.baseHourlyRateUsd;

    const enabledCurrencyMap = new Map(
      config.currencies.filter((c) => c.enabled).map((c) => [c.code.toUpperCase(), c])
    );

    const usdRule =
      enabledCurrencyMap.get('USD') ||
      config.currencies.find((c) => c.code.toUpperCase() === 'USD') || {
        code: 'USD',
        name: 'US Dollar',
        symbol: '$',
        enabled: true,
        decimals: 2,
        roundToNearest: 0,
        roundingMode: 'nearest' as const,
      };

    const enabledCountries = config.countries
      .filter((c) => c.enabled)
      .map((c) => {
        const targetCode = c.currencyCode.toUpperCase();
        const activeCurrency = enabledCurrencyMap.get(targetCode) || usdRule;
        return {
          code: c.code,
          name: c.name,
          region: c.region,
          currencyCode: activeCurrency.code,
          currencySymbol: activeCurrency.symbol,
          currencyName: activeCurrency.name,
          fallbackToUsd: activeCurrency.code !== targetCode,
          regionalDiscountEligible:
            (c.code.toUpperCase() === 'EG' || c.region === 'egypt') &&
            config.regionalDiscountEnabled &&
            config.egyptDiscountPercent > 0,
        };
      });

    const { snapshot, error } = await getExchangeRates(config.cacheDurationHours);

    return NextResponse.json(
      {
        success: true,
        data: {
          baseCurrency: config.baseCurrency,
          pricingSettings: buildPublicPricingSettings(config),
          regionalDiscountEnabled: config.regionalDiscountEnabled,
          egyptDiscountPercent: config.regionalDiscountEnabled ? config.egyptDiscountPercent : 0,
          disclaimerText: config.disclaimerText,
          projectTypes: config.projectTypes
            .filter((item) => item.enabled)
            .map((item) => enrichCatalogItemWithDynamicPrice(item, activeHourlyRateUsd)),
          features: config.features
            .filter((item) => item.enabled)
            .map((item) => enrichCatalogItemWithDynamicPrice(item, activeHourlyRateUsd)),
          integrations: config.integrations
            .filter((item) => item.enabled)
            .map((item) => enrichCatalogItemWithDynamicPrice(item, activeHourlyRateUsd)),
          complexityLevels: config.complexityLevels.filter((item) => item.enabled),
          scaleLevels: config.scaleLevels.filter((item) => item.enabled),
          extraServices: config.extraServices
            .filter((item) => item.enabled)
            .map((item) => enrichCatalogItemWithDynamicPrice(item, activeHourlyRateUsd)),
          countries: enabledCountries,
          currencies: config.currencies.filter((c) => c.enabled),
          exchangeRateStatus: {
            available: Boolean(snapshot),
            provider: snapshot?.provider || 'unavailable',
            fetchedAt: snapshot?.fetchedAt.toISOString() || null,
            isStale: snapshot ? snapshot.isStale : true,
            staleWarning:
              snapshot?.staleWarning ||
              (error
                ? 'Live exchange rates are currently unavailable. USD estimates remain available.'
                : ''),
          },
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
