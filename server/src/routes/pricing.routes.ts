import { Router, Request, Response, NextFunction } from 'express';
import { PricingConfig } from '../models/PricingConfig';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
  calculateQuoteSchema,
  pricingConfigUpdateSchema,
  pricingSettingsUpdateSchema,
} from '../schemas/validation';
import {
  buildAdminPricingSettings,
  buildPublicPricingSettings,
  calculateRegionalQuotation,
  enrichCatalogItemWithDynamicPrice,
  getOrCreatePricingConfig,
  resetGlobalPricingSettings,
  roundUsd,
  updateGlobalPricingSettings,
} from '../services/pricingEngine.service';
import {
  getExchangeRateAdminStatus,
  getExchangeRates,
} from '../services/exchangeRate.service';

const router = Router();

// GET /api/pricing/settings/public — active public pricing configuration only (no admin audit data)
router.get(
  '/settings/public',
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = await getOrCreatePricingConfig();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        success: true,
        data: buildPublicPricingSettings(config),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/pricing/catalog — public catalog of enabled options, active hourly rate, countries, currencies & cache info
router.get('/catalog', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const config = await getOrCreatePricingConfig();
    const activeHourlyRateUsd = config.baseHourlyRateUsd;

    const enabledCurrencyMap = new Map(
      config.currencies
        .filter((c) => c.enabled)
        .map((c) => [c.code.toUpperCase(), c])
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

    // Read cached exchange-rate metadata (will warm cache once if empty/expired, never per checkbox)
    const { snapshot, error } = await getExchangeRates(config.cacheDurationHours);

    res.setHeader('Cache-Control', 'no-store');
    res.json({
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
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/pricing/calculate — authoritative backend quotation calculator
router.post(
  '/calculate',
  validate(calculateQuoteSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const calculation = await calculateRegionalQuotation(req.body);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        success: true,
        data: calculation,
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/pricing/settings — protected Admin pricing settings with audit metadata
router.get(
  '/settings',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = await getOrCreatePricingConfig();
      res.json({
        success: true,
        data: buildAdminPricingSettings(config),
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/pricing/settings — update dynamic hourly rate & schedule settings (admin only)
router.put(
  '/settings',
  authenticate,
  authorize('admin'),
  validate(pricingSettingsUpdateSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await updateGlobalPricingSettings(req.body, {
        adminId: req.user?.sub || '',
        name: req.user?.name || 'Admin',
        email: req.user?.email || '',
      });

      res.json({
        success: true,
        message: `Pricing configuration updated. Active hourly rate is now $${updated.baseHourlyRateUsd}/hr USD.`,
        data: buildAdminPricingSettings(updated),
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/pricing/settings/reset — restore default pricing settings ($8/hr, USD, 6h/day, 5d/wk) (admin only)
router.post(
  '/settings/reset',
  authenticate,
  authorize('admin'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const updated = await resetGlobalPricingSettings({
        adminId: req.user?.sub || '',
        name: req.user?.name || 'Admin',
        email: req.user?.email || '',
      });

      res.json({
        success: true,
        message: 'Pricing configuration restored to default values ($8/hr USD, 6 hrs/day, 5 days/week).',
        data: buildAdminPricingSettings(updated),
      });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/pricing/config — full admin pricing configuration + exchange-rate cache status
router.get(
  '/config',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const config = await getOrCreatePricingConfig();
      const trackedCurrencies = config.currencies.map((c) => c.code);
      const exchangeRateStatus = await getExchangeRateAdminStatus(
        config.cacheDurationHours,
        trackedCurrencies
      );

      res.json({
        success: true,
        data: {
          config,
          exchangeRateStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/pricing/config — update full pricing configuration (admin only, strictly single global doc)
router.put(
  '/config',
  authenticate,
  authorize('admin'),
  validate(pricingConfigUpdateSchema),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const existing = await getOrCreatePricingConfig();

      const nextBaseHourlyRate =
        typeof req.body.baseHourlyRateUsd === 'number'
          ? roundUsd(req.body.baseHourlyRateUsd)
          : existing.baseHourlyRateUsd;
      const nextHoursPerDay =
        typeof req.body.productiveHoursPerDay === 'number'
          ? req.body.productiveHoursPerDay
          : existing.productiveHoursPerDay;
      const nextDaysPerWeek =
        typeof req.body.workingDaysPerWeek === 'number'
          ? req.body.workingDaysPerWeek
          : existing.workingDaysPerWeek;

      const rateOrScheduleChanged =
        nextBaseHourlyRate !== existing.baseHourlyRateUsd ||
        nextHoursPerDay !== existing.productiveHoursPerDay ||
        nextDaysPerWeek !== existing.workingDaysPerWeek;

      const updateFields: Record<string, unknown> = {
        ...req.body,
        singletonKey: 'global',
        baseCurrency: 'USD',
        baseHourlyRateUsd: nextBaseHourlyRate,
        productiveHoursPerDay: nextHoursPerDay,
        workingDaysPerWeek: nextDaysPerWeek,
      };

      if (rateOrScheduleChanged) {
        updateFields.pricingSettingsUpdatedAt = new Date();
        updateFields.lastUpdatedBy = {
          adminId: req.user?.sub || '',
          name: req.user?.name || 'Admin',
          email: req.user?.email || '',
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
        res.status(500).json({
          success: false,
          code: 'PRICING_CONFIG_NOT_FOUND',
          message: 'Global pricing configuration could not be updated.',
        });
        return;
      }

      const trackedCurrencies = updated.currencies.map((c) => c.code);
      const exchangeRateStatus = await getExchangeRateAdminStatus(
        updated.cacheDurationHours,
        trackedCurrencies
      );

      res.json({
        success: true,
        message: 'Pricing configuration & currency rules updated.',
        data: {
          config: updated,
          exchangeRateStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/pricing/rates/refresh — force-refresh exchange rates from provider (admin only)
router.post(
  '/rates/refresh',
  authenticate,
  authorize('admin'),
  async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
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
        res.status(snapshot ? 200 : 503).json({
          success: Boolean(snapshot),
          message: snapshot
            ? `Live refresh failed (${error}). Continuing with latest valid cached rates.`
            : `Live refresh failed (${error}) and no valid cached rates are available.`,
          data: {
            exchangeRateStatus,
          },
        });
        return;
      }

      res.json({
        success: true,
        message: 'Exchange rates refreshed from live provider.',
        data: {
          exchangeRateStatus,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
