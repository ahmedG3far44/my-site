import {
  CountryRegion,
  ICurrencyRule,
  IPricingCatalogItem,
  IPricingConfig,
  IPricingUpdatedBy,
  ISupportedCountry,
  PricingConfig,
  RoundingMode,
} from '../models/PricingConfig';
import { ExchangeRateSnapshot, getExchangeRates } from './exchangeRate.service';

export class PricingEngineError extends Error {
  http_code: number;
  code: string;

  constructor(code: string, httpCode: number, message: string) {
    super(message);
    this.name = 'PricingEngineError';
    this.code = code;
    this.http_code = httpCode;
  }
}

export interface CalculateQuoteInput {
  countryCode: string;
  projectTypeId: string;
  featureIds: string[];
  integrationIds: string[];
  complexityId: string;
  scaleId: string;
  extraServiceIds: string[];
}

export interface CalculatedLineItem {
  id: string;
  name: string;
  estimatedHours: number;
  priceUsd: number;
}

export interface CalculatedTier {
  id: string;
  name: string;
  multiplierPercent: number;
  adjustmentHours: number;
  adjustmentUsd: number;
}

export interface PricingSnapshot {
  hourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
}

export interface EffortEstimate {
  baseHours: number;
  featuresHours: number;
  integrationsHours: number;
  coreHours: number;
  complexityAdjustmentHours: number;
  scaleAdjustmentHours: number;
  extraServicesHours: number;
  totalEstimatedHours: number;
  estimatedWorkingDays: number;
  estimatedWeeks: number;
}

export interface CalculatedQuotationResult {
  pricingSnapshot: PricingSnapshot;
  effortEstimate: EffortEstimate;
  country: {
    code: string;
    name: string;
    region: CountryRegion;
  };
  currency: {
    code: string;
    name: string;
    symbol: string;
    decimals: number;
    roundToNearest: number;
    roundingMode: RoundingMode;
    fallbackToUsd: boolean;
  };
  selections: {
    projectType: CalculatedLineItem;
    features: CalculatedLineItem[];
    integrations: CalculatedLineItem[];
    complexity: CalculatedTier;
    scale: CalculatedTier;
    extraServices: CalculatedLineItem[];
  };
  usdBreakdown: {
    basePriceUsd: number;
    featuresUsd: number;
    integrationsUsd: number;
    coreSubtotalUsd: number;
    complexityAdjustmentUsd: number;
    scaleAdjustmentUsd: number;
    extraServicesUsd: number;
    subtotalUsd: number;
  };
  conversion: {
    exchangeRate: number;
    exchangeRateTimestamp: string;
    exchangeRateProvider: string;
    isStaleRate: boolean;
    staleRateWarning: string;
    convertedPrice: number;
    regionalDiscountApplied: boolean;
    regionalDiscountPercent: number;
    regionalDiscountAmount: number;
    priceAfterDiscount: number;
    finalPrice: number;
    roundingDelta: number;
  };
  disclaimerText: string;
}

export interface PublicPricingSettings {
  baseHourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
  updatedAt: string;
}

export interface AdminPricingSettings extends PublicPricingSettings {
  pricingSettingsUpdatedAt: string;
  lastUpdatedBy: IPricingUpdatedBy;
  defaults: {
    baseHourlyRateUsd: number;
    baseCurrency: 'USD';
    productiveHoursPerDay: number;
    workingDaysPerWeek: number;
  };
}

export interface PricingSettingsUpdateInput {
  baseHourlyRateUsd: number;
  baseCurrency?: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
}

/**
 * Initial installation defaults stored in the database on first boot and used when
 * the Admin explicitly restores default pricing settings.
 * Never used as a calculation fallback — active calculations strictly use the DB record.
 */
export const DEFAULT_PRICING_SETTINGS = {
  baseHourlyRateUsd: 8,
  baseCurrency: 'USD' as const,
  productiveHoursPerDay: 6,
  workingDaysPerWeek: 5,
};

export const CURRENT_CATALOG_VERSION = 2;

export const DEFAULT_PRICING_CONFIG = {
  singletonKey: 'global' as const,
  catalogVersion: CURRENT_CATALOG_VERSION,
  ...DEFAULT_PRICING_SETTINGS,
  lastUpdatedBy: {
    adminId: '',
    name: 'System Default',
    email: '',
  },
  egyptDiscountPercent: 25,
  regionalDiscountEnabled: true,
  cacheDurationHours: 12,
  disclaimerText:
    'This displayed amount is an automated preliminary estimate based on your selected scope, AI-assisted development hours, active hourly rate, and regional exchange rates. Final quotation, delivery schedule, and contract terms require technical review and admin approval.',
  projectTypes: [
    {
      id: 'landing-page',
      name: 'Landing Page / Marketing Site',
      description: 'High-conversion responsive website with modern animations and SEO setup',
      estimatedHours: 18,
      category: 'Web',
      enabled: true,
    },
    {
      id: 'business-cms',
      name: 'Business Website & Admin CMS',
      description: 'Multi-page company site with custom admin panel for content management',
      estimatedHours: 36,
      category: 'Web',
      enabled: true,
    },
    {
      id: 'fullstack-app',
      name: 'Full-Stack Web Application',
      description: 'Custom React/Next.js + Node.js/API platform with database architecture',
      estimatedHours: 66,
      category: 'Platform',
      enabled: true,
    },
    {
      id: 'ecommerce-store',
      name: 'E-Commerce Storefront',
      description: 'Product catalog, cart, checkout flow, order tracking & inventory management',
      estimatedHours: 84,
      category: 'Commerce',
      enabled: true,
    },
    {
      id: 'saas-platform',
      name: 'SaaS / Multi-Tenant Platform',
      description: 'Subscription billing, tenant isolation, analytics & enterprise architecture',
      estimatedHours: 120,
      category: 'SaaS',
      enabled: true,
    },
  ],
  features: [
    {
      id: 'custom-ui-ux',
      name: 'Custom UI/UX Design System',
      description: 'Bespoke visual language, interactive prototypes & responsive component library',
      estimatedHours: 10,
      category: 'Design',
      enabled: true,
    },
    {
      id: 'auth-rbac',
      name: 'Authentication & Role-Based Access',
      description: 'Secure JWT/OAuth login, roles, permissions & account management',
      estimatedHours: 8,
      category: 'Security',
      enabled: true,
    },
    {
      id: 'admin-dashboard',
      name: 'Admin Dashboard & CRUD Console',
      description: 'Dedicated operations dashboard for managing users, data & settings',
      estimatedHours: 14,
      category: 'Management',
      enabled: true,
    },
    {
      id: 'realtime-ws',
      name: 'Real-Time Notifications & WebSockets',
      description: 'Live activity feeds, instant alerts & real-time state updates',
      estimatedHours: 10,
      category: 'Realtime',
      enabled: true,
    },
    {
      id: 'i18n-rtl',
      name: 'Multi-Language & Arabic RTL Support',
      description: 'Full Arabic/English localization with mirrored RTL layout polish',
      estimatedHours: 8,
      category: 'Localization',
      enabled: true,
    },
    {
      id: 'analytics-reporting',
      name: 'Analytics & Exportable Reports',
      description: 'Interactive KPI charts, date filters & CSV/PDF export tools',
      estimatedHours: 10,
      category: 'Data',
      enabled: true,
    },
    {
      id: 'search-filtering',
      name: 'Advanced Search & Filtering',
      description: 'Indexed full-text search, multi-facet filtering & fast pagination',
      estimatedHours: 6,
      category: 'UX',
      enabled: true,
    },
    {
      id: 'seo-performance',
      name: 'Technical SEO & Performance Tuning',
      description: 'Structured metadata, OpenGraph, sitemap & Core Web Vitals optimization',
      estimatedHours: 6,
      category: 'Growth',
      enabled: true,
    },
  ],
  integrations: [
    {
      id: 'payment-gateway',
      name: 'Payment Gateway Integration',
      description: 'Stripe, Paymob, Tap Payments or Moyasar checkout & webhook handling',
      estimatedHours: 10,
      category: 'Payments',
      enabled: true,
    },
    {
      id: 'third-party-api',
      name: 'Third-Party REST / GraphQL APIs',
      description: 'External CRM, ERP, shipping or external service synchronization',
      estimatedHours: 8,
      category: 'API',
      enabled: true,
    },
    {
      id: 'email-whatsapp',
      name: 'Transactional Email / WhatsApp Alerts',
      description: 'Automated order confirmations, OTP verification & notification templates',
      estimatedHours: 6,
      category: 'Messaging',
      enabled: true,
    },
    {
      id: 'cloud-storage-cdn',
      name: 'Cloud Media Uploads & CDN',
      description: 'Signed Cloudinary / S3 uploads with optimization & cleanup pipelines',
      estimatedHours: 5,
      category: 'Infrastructure',
      enabled: true,
    },
    {
      id: 'ai-llm-integration',
      name: 'AI / LLM Assistant Integration',
      description: 'Smart search, automated workflows, or conversational AI capabilities',
      estimatedHours: 14,
      category: 'AI',
      enabled: true,
    },
  ],
  complexityLevels: [
    {
      id: 'standard',
      name: 'Standard',
      description: 'Clean CRUD workflows, standard security & proven architecture',
      multiplierPercent: 0,
      enabled: true,
    },
    {
      id: 'advanced',
      name: 'Advanced',
      description: 'Custom business rules, multi-step workflows & fine-grained permissions',
      multiplierPercent: 20,
      enabled: true,
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      description: 'High concurrency, audit trails, complex integrations & strict SLAs',
      multiplierPercent: 45,
      enabled: true,
    },
  ],
  scaleLevels: [
    {
      id: 'mvp',
      name: 'Small / MVP',
      description: '1–5 core modules focused on fast market launch',
      multiplierPercent: 0,
      enabled: true,
    },
    {
      id: 'growth',
      name: 'Medium / Growth',
      description: '6–15 modules engineered for scaling users and teams',
      multiplierPercent: 15,
      enabled: true,
    },
    {
      id: 'enterprise-scale',
      name: 'Large / Multi-Region',
      description: '15+ modules with high-availability & scalable cloud deployment',
      multiplierPercent: 35,
      enabled: true,
    },
  ],
  extraServices: [
    {
      id: 'cicd-docker',
      name: 'Docker & CI/CD Deployment Setup',
      description: 'Containerized production deployment, Nginx reverse proxy & automated pipelines',
      estimatedHours: 6,
      category: 'DevOps',
      enabled: true,
    },
    {
      id: 'automated-testing',
      name: 'Automated Testing Suite',
      description: 'Unit, API integration & critical end-to-end test coverage',
      estimatedHours: 10,
      category: 'QA',
      enabled: true,
    },
    {
      id: 'docs-handover',
      name: 'Technical Docs & Team Handover',
      description: 'Architecture runbooks, API documentation & recorded walkthrough session',
      estimatedHours: 5,
      category: 'Deliverable',
      enabled: true,
    },
    {
      id: 'express-delivery',
      name: 'Priority Express Delivery',
      description: 'Accelerated sprint schedule with priority engineering bandwidth',
      estimatedHours: 12,
      category: 'Timeline',
      enabled: true,
    },
    {
      id: 'maintenance-sla',
      name: '3-Month Post-Launch Support',
      description: 'Bug fixes, dependency updates, uptime monitoring & minor enhancements',
      estimatedHours: 12,
      category: 'Support',
      enabled: true,
    },
  ],
  currencies: [
    {
      code: 'USD',
      name: 'US Dollar',
      symbol: '$',
      enabled: true,
      decimals: 2,
      roundToNearest: 0,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'EGP',
      name: 'Egyptian Pound',
      symbol: 'EGP',
      enabled: true,
      decimals: 0,
      roundToNearest: 50,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'AED',
      name: 'UAE Dirham',
      symbol: 'AED',
      enabled: true,
      decimals: 0,
      roundToNearest: 10,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'SAR',
      name: 'Saudi Riyal',
      symbol: 'SAR',
      enabled: true,
      decimals: 0,
      roundToNearest: 10,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'QAR',
      name: 'Qatari Riyal',
      symbol: 'QAR',
      enabled: true,
      decimals: 0,
      roundToNearest: 10,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'KWD',
      name: 'Kuwaiti Dinar',
      symbol: 'KWD',
      enabled: true,
      decimals: 3,
      roundToNearest: 0,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'BHD',
      name: 'Bahraini Dinar',
      symbol: 'BHD',
      enabled: true,
      decimals: 3,
      roundToNearest: 0,
      roundingMode: 'nearest' as RoundingMode,
    },
    {
      code: 'OMR',
      name: 'Omani Rial',
      symbol: 'OMR',
      enabled: true,
      decimals: 3,
      roundToNearest: 0,
      roundingMode: 'nearest' as RoundingMode,
    },
  ],
  countries: [
    { code: 'EG', name: 'Egypt', region: 'egypt' as CountryRegion, currencyCode: 'EGP', enabled: true },
    {
      code: 'AE',
      name: 'United Arab Emirates',
      region: 'gcc' as CountryRegion,
      currencyCode: 'AED',
      enabled: true,
    },
    {
      code: 'SA',
      name: 'Saudi Arabia',
      region: 'gcc' as CountryRegion,
      currencyCode: 'SAR',
      enabled: true,
    },
    { code: 'QA', name: 'Qatar', region: 'gcc' as CountryRegion, currencyCode: 'QAR', enabled: true },
    { code: 'KW', name: 'Kuwait', region: 'gcc' as CountryRegion, currencyCode: 'KWD', enabled: true },
    { code: 'BH', name: 'Bahrain', region: 'gcc' as CountryRegion, currencyCode: 'BHD', enabled: true },
    { code: 'OM', name: 'Oman', region: 'gcc' as CountryRegion, currencyCode: 'OMR', enabled: true },
    {
      code: 'OTHER',
      name: 'Other / International',
      region: 'other' as CountryRegion,
      currencyCode: 'USD',
      enabled: true,
    },
  ],
};

export function roundUsd(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function roundHours(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/**
 * Dynamic pricing formula:
 * Project Price (USD) = Estimated Development Hours × Active Admin Hourly Rate
 */
export function calculateUsdFromHours(estimatedHours: number, activeHourlyRateUsd: number): number {
  if (!Number.isFinite(activeHourlyRateUsd) || activeHourlyRateUsd <= 0) {
    throw new PricingEngineError(
      'INVALID_HOURLY_RATE',
      500,
      'Active hourly rate configuration is invalid. Please contact the administrator.'
    );
  }
  const safeHours = Number.isFinite(estimatedHours) && estimatedHours >= 0 ? estimatedHours : 0;
  return roundUsd(safeHours * activeHourlyRateUsd);
}

export function calculateTimelineFromHours(
  totalEstimatedHours: number,
  productiveHoursPerDay: number,
  workingDaysPerWeek: number
): { estimatedWorkingDays: number; estimatedWeeks: number } {
  if (!Number.isFinite(productiveHoursPerDay) || productiveHoursPerDay <= 0) {
    throw new PricingEngineError(
      'INVALID_SCHEDULE_CONFIG',
      500,
      'Productive hours per day configuration is invalid.'
    );
  }
  if (!Number.isFinite(workingDaysPerWeek) || workingDaysPerWeek <= 0) {
    throw new PricingEngineError(
      'INVALID_SCHEDULE_CONFIG',
      500,
      'Working days per week configuration is invalid.'
    );
  }

  const safeHours = Number.isFinite(totalEstimatedHours) && totalEstimatedHours >= 0 ? totalEstimatedHours : 0;
  const estimatedWorkingDays =
    safeHours > 0 ? Math.ceil(safeHours / productiveHoursPerDay - 1e-9) : 0;
  const estimatedWeeks = roundHours(estimatedWorkingDays / workingDaysPerWeek);
  return { estimatedWorkingDays, estimatedWeeks };
}

export function enrichCatalogItemWithDynamicPrice(
  item: IPricingCatalogItem,
  activeHourlyRateUsd: number
): IPricingCatalogItem & { priceUsd: number } {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    estimatedHours: item.estimatedHours,
    priceUsd: calculateUsdFromHours(item.estimatedHours, activeHourlyRateUsd),
    category: item.category,
    enabled: item.enabled,
  };
}

export function applyCurrencyRounding(value: number, rule: ICurrencyRule): number {
  const decimals = Math.max(0, Math.min(3, Math.round(rule.decimals)));
  const step = Number(rule.roundToNearest) || 0;
  const mode = rule.roundingMode || 'nearest';

  const applyMode = (n: number): number => {
    if (mode === 'ceil') return Math.ceil(n - 1e-9);
    if (mode === 'floor') return Math.floor(n + 1e-9);
    return Math.round(n);
  };

  let rounded: number;
  if (step > 0) {
    rounded = applyMode(value / step) * step;
  } else {
    const factor = 10 ** decimals;
    rounded = applyMode(value * factor) / factor;
  }

  const fixedFactor = 10 ** decimals;
  return Math.round((rounded + Number.EPSILON) * fixedFactor) / fixedFactor;
}

type RawLegacyCatalogItem = Partial<IPricingCatalogItem> & { priceUsd?: number };

// Legacy pre-AI default hours used to safely auto-migrate unedited v1 catalog items to v2 AI-assisted hours
const LEGACY_V1_DEFAULT_HOURS: Record<string, number> = {
  'landing-page': 75,
  'business-cms': 150,
  'fullstack-app': 300,
  'ecommerce-store': 375,
  'saas-platform': 560,
  'custom-ui-ux': 50,
  'auth-rbac': 45,
  'admin-dashboard': 70,
  'realtime-ws': 50,
  'i18n-rtl': 38,
  'analytics-reporting': 45,
  'search-filtering': 30,
  'seo-performance': 30,
  'payment-gateway': 50,
  'third-party-api': 38,
  'email-whatsapp': 30,
  'cloud-storage-cdn': 25,
  'ai-llm-integration': 60,
  'cicd-docker': 36,
  'automated-testing': 50,
  'docs-handover': 25,
  'express-delivery': 60,
  'maintenance-sla': 55,
};

function migrateLegacyCatalogList(
  rawItems: RawLegacyCatalogItem[] | undefined,
  defaultItems: IPricingCatalogItem[],
  upgradeV1Defaults: boolean
): { items: IPricingCatalogItem[]; changed: boolean } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: defaultItems, changed: true };
  }

  const defaultById = new Map(defaultItems.map((item) => [item.id, item]));
  let changed = false;

  const migrated = rawItems.map((item) => {
    const hasHours =
      typeof item.estimatedHours === 'number' &&
      Number.isFinite(item.estimatedHours) &&
      item.estimatedHours >= 0;
    const hasLegacyPrice = 'priceUsd' in item && item.priceUsd !== undefined;
    const defaultMatch = item.id ? defaultById.get(item.id) : undefined;

    let estimatedHours = hasHours ? item.estimatedHours! : 0;
    if (!hasHours) {
      changed = true;
      if (defaultMatch) {
        estimatedHours = defaultMatch.estimatedHours;
      } else if (
        typeof item.priceUsd === 'number' &&
        Number.isFinite(item.priceUsd) &&
        item.priceUsd >= 0
      ) {
        estimatedHours = roundHours(item.priceUsd / DEFAULT_PRICING_SETTINGS.baseHourlyRateUsd / 4);
      }
    } else {
      if (hasLegacyPrice) {
        changed = true;
      }
      if (
        upgradeV1Defaults &&
        defaultMatch &&
        item.id &&
        LEGACY_V1_DEFAULT_HOURS[item.id] === estimatedHours
      ) {
        estimatedHours = defaultMatch.estimatedHours;
        changed = true;
      }
    }

    return {
      id: item.id || `item-${Date.now().toString(36)}`,
      name: item.name || 'Unnamed Item',
      description: item.description || '',
      estimatedHours,
      category: item.category || '',
      enabled: typeof item.enabled === 'boolean' ? item.enabled : true,
    };
  });

  return { items: migrated, changed };
}

/**
 * Retrieves the single global PricingConfig document, creating or migrating it if needed.
 * Enforces strictly one active global pricing record in the database.
 */
export async function getOrCreatePricingConfig(): Promise<IPricingConfig> {
  const existingDocs = await PricingConfig.find().sort({ updatedAt: -1 });

  if (existingDocs.length === 0) {
    try {
      return await PricingConfig.create({
        ...DEFAULT_PRICING_CONFIG,
        pricingSettingsUpdatedAt: new Date(),
      });
    } catch (err) {
      // Handle concurrent first-request race on singletonKey unique index
      if (
        typeof err === 'object' &&
        err !== null &&
        'code' in err &&
        (err as { code?: number }).code === 11000
      ) {
        const raced = await PricingConfig.findOne({ singletonKey: 'global' });
        if (raced) return raced;
      }
      throw err;
    }
  }

  // Deduplicate if any legacy state had more than one document
  const primary =
    existingDocs.find((doc) => doc.singletonKey === 'global') || existingDocs[0];
  if (existingDocs.length > 1) {
    const duplicateIds = existingDocs
      .filter((doc) => String(doc._id) !== String(primary._id))
      .map((doc) => doc._id);
    if (duplicateIds.length > 0) {
      await PricingConfig.deleteMany({ _id: { $in: duplicateIds } });
    }
  }

  // Inspect raw document to detect legacy fixed-USD fields or missing hourly-rate settings
  const rawDoc = (await PricingConfig.collection.findOne({ _id: primary._id })) as Record<
    string,
    unknown
  > | null;

  let needsMigration = false;
  const setFields: Record<string, unknown> = {};

  if (!rawDoc || rawDoc.singletonKey !== 'global') {
    setFields.singletonKey = 'global';
    needsMigration = true;
  }

  if (
    typeof rawDoc?.baseHourlyRateUsd !== 'number' ||
    !Number.isFinite(rawDoc.baseHourlyRateUsd) ||
    rawDoc.baseHourlyRateUsd <= 0
  ) {
    setFields.baseHourlyRateUsd = DEFAULT_PRICING_SETTINGS.baseHourlyRateUsd;
    needsMigration = true;
  }

  if (
    typeof rawDoc?.productiveHoursPerDay !== 'number' ||
    !Number.isFinite(rawDoc.productiveHoursPerDay) ||
    rawDoc.productiveHoursPerDay < 1
  ) {
    setFields.productiveHoursPerDay = DEFAULT_PRICING_SETTINGS.productiveHoursPerDay;
    needsMigration = true;
  }

  if (
    typeof rawDoc?.workingDaysPerWeek !== 'number' ||
    !Number.isFinite(rawDoc.workingDaysPerWeek) ||
    rawDoc.workingDaysPerWeek < 1
  ) {
    setFields.workingDaysPerWeek = DEFAULT_PRICING_SETTINGS.workingDaysPerWeek;
    needsMigration = true;
  }

  if (!rawDoc?.pricingSettingsUpdatedAt) {
    setFields.pricingSettingsUpdatedAt = primary.updatedAt || new Date();
    needsMigration = true;
  }

  if (!rawDoc?.lastUpdatedBy || typeof rawDoc.lastUpdatedBy !== 'object') {
    setFields.lastUpdatedBy = {
      adminId: '',
      name: 'System Default',
      email: '',
    };
    needsMigration = true;
  }

  const rawCatalogVersion =
    typeof rawDoc?.catalogVersion === 'number' ? rawDoc.catalogVersion : 1;
  const upgradeV1Defaults = rawCatalogVersion < CURRENT_CATALOG_VERSION;

  if (upgradeV1Defaults) {
    setFields.catalogVersion = CURRENT_CATALOG_VERSION;
    needsMigration = true;
  }

  const catalogKeys = [
    'projectTypes',
    'features',
    'integrations',
    'extraServices',
  ] as const;

  for (const key of catalogKeys) {
    const migrated = migrateLegacyCatalogList(
      rawDoc?.[key] as RawLegacyCatalogItem[] | undefined,
      DEFAULT_PRICING_CONFIG[key],
      upgradeV1Defaults
    );
    if (migrated.changed) {
      setFields[key] = migrated.items;
      needsMigration = true;
    }
  }

  if (needsMigration) {
    await PricingConfig.collection.updateOne(
      { _id: primary._id },
      { $set: setFields }
    );
    const refreshed = await PricingConfig.findById(primary._id);
    if (refreshed) return refreshed;
  }

  return primary;
}

export function buildPublicPricingSettings(config: IPricingConfig): PublicPricingSettings {
  return {
    baseHourlyRateUsd: config.baseHourlyRateUsd,
    baseCurrency: config.baseCurrency,
    productiveHoursPerDay: config.productiveHoursPerDay,
    workingDaysPerWeek: config.workingDaysPerWeek,
    updatedAt: (config.pricingSettingsUpdatedAt || config.updatedAt || new Date()).toISOString(),
  };
}

export function buildAdminPricingSettings(config: IPricingConfig): AdminPricingSettings {
  const updatedAtDate = config.pricingSettingsUpdatedAt || config.updatedAt || new Date();
  return {
    baseHourlyRateUsd: config.baseHourlyRateUsd,
    baseCurrency: config.baseCurrency,
    productiveHoursPerDay: config.productiveHoursPerDay,
    workingDaysPerWeek: config.workingDaysPerWeek,
    updatedAt: (config.updatedAt || updatedAtDate).toISOString(),
    pricingSettingsUpdatedAt: updatedAtDate.toISOString(),
    lastUpdatedBy: {
      adminId: config.lastUpdatedBy?.adminId || '',
      name: config.lastUpdatedBy?.name || 'System Default',
      email: config.lastUpdatedBy?.email || '',
    },
    defaults: { ...DEFAULT_PRICING_SETTINGS },
  };
}

export async function updateGlobalPricingSettings(
  input: PricingSettingsUpdateInput,
  adminUser: IPricingUpdatedBy
): Promise<IPricingConfig> {
  await getOrCreatePricingConfig();

  const normalizedRate = roundUsd(input.baseHourlyRateUsd);
  if (!Number.isFinite(normalizedRate) || normalizedRate <= 0) {
    throw new PricingEngineError(
      'INVALID_HOURLY_RATE',
      400,
      'Base hourly rate must be greater than $0.'
    );
  }

  const now = new Date();
  const updated = await PricingConfig.findOneAndUpdate(
    { singletonKey: 'global' },
    {
      $set: {
        baseHourlyRateUsd: normalizedRate,
        baseCurrency: 'USD',
        productiveHoursPerDay: input.productiveHoursPerDay,
        workingDaysPerWeek: input.workingDaysPerWeek,
        pricingSettingsUpdatedAt: now,
        lastUpdatedBy: {
          adminId: adminUser.adminId,
          name: adminUser.name,
          email: adminUser.email,
        },
      },
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new PricingEngineError(
      'PRICING_CONFIG_NOT_FOUND',
      500,
      'Global pricing configuration could not be updated.'
    );
  }

  return updated;
}

export async function resetGlobalPricingSettings(
  adminUser: IPricingUpdatedBy
): Promise<IPricingConfig> {
  return updateGlobalPricingSettings(
    {
      baseHourlyRateUsd: DEFAULT_PRICING_SETTINGS.baseHourlyRateUsd,
      baseCurrency: DEFAULT_PRICING_SETTINGS.baseCurrency,
      productiveHoursPerDay: DEFAULT_PRICING_SETTINGS.productiveHoursPerDay,
      workingDaysPerWeek: DEFAULT_PRICING_SETTINGS.workingDaysPerWeek,
    },
    adminUser
  );
}

function resolveCountryAndCurrency(
  config: IPricingConfig,
  requestedCountryCode: string
): {
  country: ISupportedCountry;
  currency: ICurrencyRule;
  fallbackToUsd: boolean;
} {
  const normalizedCode = (requestedCountryCode || 'OTHER').trim().toUpperCase();

  const defaultOtherCountry: ISupportedCountry = {
    code: 'OTHER',
    name: 'Other / International',
    region: 'other',
    currencyCode: 'USD',
    enabled: true,
  };

  const defaultUsdRule: ICurrencyRule = {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    enabled: true,
    decimals: 2,
    roundToNearest: 0,
    roundingMode: 'nearest',
  };

  const usdRule = config.currencies.find((c) => c.code.toUpperCase() === 'USD') || defaultUsdRule;

  const matchedCountry = config.countries.find(
    (c) => c.code.toUpperCase() === normalizedCode && c.enabled
  );

  const country =
    matchedCountry ||
    config.countries.find((c) => c.code.toUpperCase() === 'OTHER' && c.enabled) ||
    defaultOtherCountry;

  const targetCurrencyCode = country.currencyCode.toUpperCase();
  const targetCurrency = config.currencies.find(
    (c) => c.code.toUpperCase() === targetCurrencyCode
  );

  if (targetCurrency && targetCurrency.enabled) {
    return {
      country,
      currency: targetCurrency,
      fallbackToUsd: false,
    };
  }

  return {
    country,
    currency: { ...usdRule, enabled: true },
    fallbackToUsd: targetCurrencyCode !== 'USD',
  };
}

export interface CalculateQuotationOptions {
  configOverride?: IPricingConfig;
  getExchangeRatesFn?: (
    cacheDurationHours: number
  ) => Promise<{ snapshot: ExchangeRateSnapshot | null; error?: string }>;
}

/**
 * Authoritative backend pricing engine.
 * - Never accepts or trusts any prices, totals, discounts, or hourly rates from the client.
 * - Retrieves active hourly rate from the database pricing configuration.
 * - Computes Estimated Development Hours independently of the hourly rate.
 * - Calculates USD price via: Project Price (USD) = Estimated Development Hours × Active Admin Hourly Rate.
 * - Performs regional currency conversion AFTER calculating USD price.
 */
export async function calculateRegionalQuotation(
  input: CalculateQuoteInput,
  configOrOptions?: IPricingConfig | CalculateQuotationOptions
): Promise<CalculatedQuotationResult> {
  const options: CalculateQuotationOptions =
    configOrOptions && 'projectTypes' in configOrOptions
      ? { configOverride: configOrOptions }
      : (configOrOptions as CalculateQuotationOptions | undefined) || {};

  const config = options.configOverride || (await getOrCreatePricingConfig());
  const fetchRates = options.getExchangeRatesFn || getExchangeRates;

  const activeHourlyRateUsd = config.baseHourlyRateUsd;
  if (!Number.isFinite(activeHourlyRateUsd) || activeHourlyRateUsd <= 0) {
    throw new PricingEngineError(
      'INVALID_HOURLY_RATE',
      500,
      'Active hourly rate configuration is invalid.'
    );
  }

  const productiveHoursPerDay = config.productiveHoursPerDay;
  const workingDaysPerWeek = config.workingDaysPerWeek;

  // 1. Validate & resolve Base Project Type (estimated hours)
  const projectType = config.projectTypes.find(
    (p) => p.id === input.projectTypeId && p.enabled
  );
  if (!projectType) {
    throw new PricingEngineError(
      'INVALID_PROJECT_TYPE',
      400,
      'Selected project type is invalid or currently unavailable.'
    );
  }

  // 2. Validate & resolve Features + Integrations (estimated hours, deduplicated)
  const uniqueFeatureIds = Array.from(new Set(input.featureIds || []));
  const selectedFeatures: CalculatedLineItem[] = [];
  for (const id of uniqueFeatureIds) {
    const found = config.features.find((f) => f.id === id && f.enabled);
    if (!found) {
      throw new PricingEngineError(
        'INVALID_FEATURE',
        400,
        `Selected feature "${id}" is invalid or currently unavailable.`
      );
    }
    selectedFeatures.push({
      id: found.id,
      name: found.name,
      estimatedHours: found.estimatedHours,
      priceUsd: calculateUsdFromHours(found.estimatedHours, activeHourlyRateUsd),
    });
  }

  const uniqueIntegrationIds = Array.from(new Set(input.integrationIds || []));
  const selectedIntegrations: CalculatedLineItem[] = [];
  for (const id of uniqueIntegrationIds) {
    const found = config.integrations.find((item) => item.id === id && item.enabled);
    if (!found) {
      throw new PricingEngineError(
        'INVALID_INTEGRATION',
        400,
        `Selected integration "${id}" is invalid or currently unavailable.`
      );
    }
    selectedIntegrations.push({
      id: found.id,
      name: found.name,
      estimatedHours: found.estimatedHours,
      priceUsd: calculateUsdFromHours(found.estimatedHours, activeHourlyRateUsd),
    });
  }

  // 3. Validate & resolve Complexity & Scale multipliers
  const complexity = config.complexityLevels.find(
    (c) => c.id === input.complexityId && c.enabled
  );
  if (!complexity) {
    throw new PricingEngineError(
      'INVALID_COMPLEXITY',
      400,
      'Selected complexity level is invalid or currently unavailable.'
    );
  }

  const scale = config.scaleLevels.find((s) => s.id === input.scaleId && s.enabled);
  if (!scale) {
    throw new PricingEngineError(
      'INVALID_SCALE',
      400,
      'Selected project scale is invalid or currently unavailable.'
    );
  }

  // 4. Validate & resolve Optional Deliverables & Extra Services (estimated hours, deduplicated)
  const uniqueExtraIds = Array.from(new Set(input.extraServiceIds || []));
  const selectedExtras: CalculatedLineItem[] = [];
  for (const id of uniqueExtraIds) {
    const found = config.extraServices.find((e) => e.id === id && e.enabled);
    if (!found) {
      throw new PricingEngineError(
        'INVALID_EXTRA_SERVICE',
        400,
        `Selected optional service "${id}" is invalid or currently unavailable.`
      );
    }
    selectedExtras.push({
      id: found.id,
      name: found.name,
      estimatedHours: found.estimatedHours,
      priceUsd: calculateUsdFromHours(found.estimatedHours, activeHourlyRateUsd),
    });
  }

  // 5. Calculate Estimated Development Hours (strictly independent of hourly rate)
  const baseHours = roundHours(projectType.estimatedHours);
  const featuresHours = roundHours(
    selectedFeatures.reduce((sum, f) => sum + f.estimatedHours, 0)
  );
  const integrationsHours = roundHours(
    selectedIntegrations.reduce((sum, i) => sum + i.estimatedHours, 0)
  );
  const coreHours = roundHours(baseHours + featuresHours + integrationsHours);

  const complexityAdjustmentHours = roundHours(
    coreHours * (complexity.multiplierPercent / 100)
  );
  const scaleAdjustmentHours = roundHours(coreHours * (scale.multiplierPercent / 100));
  const extraServicesHours = roundHours(
    selectedExtras.reduce((sum, e) => sum + e.estimatedHours, 0)
  );

  const totalEstimatedHours = roundHours(
    baseHours +
      featuresHours +
      integrationsHours +
      complexityAdjustmentHours +
      scaleAdjustmentHours +
      extraServicesHours
  );

  const { estimatedWorkingDays, estimatedWeeks } = calculateTimelineFromHours(
    totalEstimatedHours,
    productiveHoursPerDay,
    workingDaysPerWeek
  );

  // 6. Calculate USD Price strictly via: Estimated Development Hours × Active Admin Hourly Rate
  const basePriceUsd = calculateUsdFromHours(baseHours, activeHourlyRateUsd);
  const featuresUsd = calculateUsdFromHours(featuresHours, activeHourlyRateUsd);
  const integrationsUsd = calculateUsdFromHours(integrationsHours, activeHourlyRateUsd);
  const coreSubtotalUsd = calculateUsdFromHours(coreHours, activeHourlyRateUsd);
  const complexityAdjustmentUsd = calculateUsdFromHours(
    complexityAdjustmentHours,
    activeHourlyRateUsd
  );
  const scaleAdjustmentUsd = calculateUsdFromHours(scaleAdjustmentHours, activeHourlyRateUsd);
  const extraServicesUsd = calculateUsdFromHours(extraServicesHours, activeHourlyRateUsd);
  const subtotalUsd = calculateUsdFromHours(totalEstimatedHours, activeHourlyRateUsd);

  // 7. Resolve Country, Currency & Exchange Rate (conversion ALWAYS happens AFTER USD price)
  const { country, currency, fallbackToUsd } = resolveCountryAndCurrency(
    config,
    input.countryCode
  );

  let exchangeRate = 1;
  let exchangeRateTimestamp = new Date().toISOString();
  let exchangeRateProvider = 'USD Base Currency';
  let isStaleRate = false;
  let staleRateWarning = '';

  if (currency.code !== 'USD') {
    const { snapshot, error } = await fetchRates(config.cacheDurationHours);
    if (!snapshot) {
      throw new PricingEngineError(
        'EXCHANGE_RATE_UNAVAILABLE',
        503,
        `Live exchange rates for ${currency.code} are currently unavailable and no valid cached rates exist (${error || 'provider unreachable'}). Please try again shortly or switch to USD.`
      );
    }

    const rate = snapshot.rates[currency.code];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      throw new PricingEngineError(
        'CURRENCY_RATE_NOT_FOUND',
        503,
        `Exchange rate for ${currency.code} is not available from the current exchange-rate provider.`
      );
    }

    exchangeRate = rate;
    exchangeRateTimestamp = snapshot.fetchedAt.toISOString();
    exchangeRateProvider = snapshot.provider;
    isStaleRate = snapshot.isStale;
    staleRateWarning = snapshot.staleWarning;
  }

  const convertedPrice = roundUsd(subtotalUsd * exchangeRate);

  // 8. Apply Egypt Regional Discount AFTER converting USD -> target currency
  const isEgypt = country.code.toUpperCase() === 'EG' || country.region === 'egypt';
  const regionalDiscountApplied =
    isEgypt && Boolean(config.regionalDiscountEnabled) && config.egyptDiscountPercent > 0;
  const regionalDiscountPercent = regionalDiscountApplied ? config.egyptDiscountPercent : 0;
  const regionalDiscountRate = regionalDiscountPercent / 100;

  const regionalDiscountAmount = roundUsd(convertedPrice * regionalDiscountRate);
  const priceAfterDiscount = roundUsd(convertedPrice * (1 - regionalDiscountRate));

  // 9. Round final amount appropriately for the target currency
  const finalPrice = applyCurrencyRounding(priceAfterDiscount, currency);
  const roundingDelta = roundUsd(finalPrice - priceAfterDiscount);

  return {
    pricingSnapshot: {
      hourlyRateUsd: activeHourlyRateUsd,
      baseCurrency: 'USD',
      productiveHoursPerDay,
      workingDaysPerWeek,
    },
    effortEstimate: {
      baseHours,
      featuresHours,
      integrationsHours,
      coreHours,
      complexityAdjustmentHours,
      scaleAdjustmentHours,
      extraServicesHours,
      totalEstimatedHours,
      estimatedWorkingDays,
      estimatedWeeks,
    },
    country: {
      code: country.code,
      name: country.name,
      region: country.region,
    },
    currency: {
      code: currency.code,
      name: currency.name,
      symbol: currency.symbol,
      decimals: currency.decimals,
      roundToNearest: currency.roundToNearest,
      roundingMode: currency.roundingMode,
      fallbackToUsd,
    },
    selections: {
      projectType: {
        id: projectType.id,
        name: projectType.name,
        estimatedHours: projectType.estimatedHours,
        priceUsd: basePriceUsd,
      },
      features: selectedFeatures,
      integrations: selectedIntegrations,
      complexity: {
        id: complexity.id,
        name: complexity.name,
        multiplierPercent: complexity.multiplierPercent,
        adjustmentHours: complexityAdjustmentHours,
        adjustmentUsd: complexityAdjustmentUsd,
      },
      scale: {
        id: scale.id,
        name: scale.name,
        multiplierPercent: scale.multiplierPercent,
        adjustmentHours: scaleAdjustmentHours,
        adjustmentUsd: scaleAdjustmentUsd,
      },
      extraServices: selectedExtras,
    },
    usdBreakdown: {
      basePriceUsd,
      featuresUsd,
      integrationsUsd,
      coreSubtotalUsd,
      complexityAdjustmentUsd,
      scaleAdjustmentUsd,
      extraServicesUsd,
      subtotalUsd,
    },
    conversion: {
      exchangeRate,
      exchangeRateTimestamp,
      exchangeRateProvider,
      isStaleRate,
      staleRateWarning,
      convertedPrice,
      regionalDiscountApplied,
      regionalDiscountPercent,
      regionalDiscountAmount,
      priceAfterDiscount,
      finalPrice,
      roundingDelta,
    },
    disclaimerText: config.disclaimerText,
  };
}
