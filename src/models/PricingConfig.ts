import mongoose, { Document, Schema } from 'mongoose';

export type RoundingMode = 'nearest' | 'ceil' | 'floor';
export type CountryRegion = 'egypt' | 'gcc' | 'other';

export interface IPricingCatalogItem {
  id: string;
  name: string;
  description: string;
  estimatedHours: number;
  category?: string;
  enabled: boolean;
}

export interface IPricingUpdatedBy {
  adminId: string;
  name: string;
  email: string;
}

export interface IPricingMultiplierTier {
  id: string;
  name: string;
  description: string;
  multiplierPercent: number;
  enabled: boolean;
}

export interface ICurrencyRule {
  code: string;
  name: string;
  symbol: string;
  enabled: boolean;
  decimals: number;
  roundToNearest: number;
  roundingMode: RoundingMode;
}

export interface ISupportedCountry {
  code: string;
  name: string;
  region: CountryRegion;
  currencyCode: string;
  enabled: boolean;
}

export interface IPricingConfig extends Document {
  singletonKey: 'global';
  catalogVersion: number;
  baseHourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
  pricingSettingsUpdatedAt: Date;
  lastUpdatedBy: IPricingUpdatedBy;
  egyptDiscountPercent: number;
  regionalDiscountEnabled: boolean;
  cacheDurationHours: number;
  disclaimerText: string;
  projectTypes: IPricingCatalogItem[];
  features: IPricingCatalogItem[];
  integrations: IPricingCatalogItem[];
  complexityLevels: IPricingMultiplierTier[];
  scaleLevels: IPricingMultiplierTier[];
  extraServices: IPricingCatalogItem[];
  currencies: ICurrencyRule[];
  countries: ISupportedCountry[];
  createdAt: Date;
  updatedAt: Date;
}

const PricingCatalogItemSchema = new Schema<IPricingCatalogItem>(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    estimatedHours: { type: Number, required: true, min: 0 },
    category: { type: String, default: '', trim: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const PricingUpdatedBySchema = new Schema<IPricingUpdatedBy>(
  {
    adminId: { type: String, default: '', trim: true },
    name: { type: String, default: 'System Default', trim: true },
    email: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const PricingMultiplierTierSchema = new Schema<IPricingMultiplierTier>(
  {
    id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    multiplierPercent: { type: Number, required: true, min: 0, max: 300 },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const CurrencyRuleSchema = new Schema<ICurrencyRule>(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    decimals: { type: Number, default: 2, min: 0, max: 3 },
    roundToNearest: { type: Number, default: 0, min: 0 },
    roundingMode: {
      type: String,
      enum: ['nearest', 'ceil', 'floor'],
      default: 'nearest',
    },
  },
  { _id: false }
);

const SupportedCountrySchema = new Schema<ISupportedCountry>(
  {
    code: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    region: {
      type: String,
      enum: ['egypt', 'gcc', 'other'],
      default: 'other',
    },
    currencyCode: { type: String, required: true, uppercase: true, trim: true },
    enabled: { type: Boolean, default: true },
  },
  { _id: false }
);

const PricingConfigSchema = new Schema<IPricingConfig>(
  {
    singletonKey: {
      type: String,
      enum: ['global'],
      default: 'global',
      unique: true,
      immutable: true,
    },
    catalogVersion: {
      type: Number,
      default: 2,
    },
    baseHourlyRateUsd: {
      type: Number,
      required: true,
      default: 8,
      min: [0.01, 'Base hourly rate must be greater than 0'],
      max: [10000, 'Base hourly rate cannot exceed $10,000/hr'],
    },
    baseCurrency: { type: String, enum: ['USD'], default: 'USD' },
    productiveHoursPerDay: {
      type: Number,
      required: true,
      default: 6,
      min: [1, 'Productive hours per day must be at least 1'],
      max: [24, 'Productive hours per day cannot exceed 24'],
    },
    workingDaysPerWeek: {
      type: Number,
      required: true,
      default: 5,
      min: [1, 'Working days per week must be at least 1'],
      max: [7, 'Working days per week cannot exceed 7'],
    },
    pricingSettingsUpdatedAt: { type: Date, default: () => new Date() },
    lastUpdatedBy: {
      type: PricingUpdatedBySchema,
      default: () => ({ adminId: '', name: 'System Default', email: '' }),
    },
    egyptDiscountPercent: { type: Number, default: 25, min: 0, max: 90 },
    regionalDiscountEnabled: { type: Boolean, default: true },
    cacheDurationHours: { type: Number, default: 12, min: 1, max: 168 },
    disclaimerText: {
      type: String,
      default:
        'This quotation is an automated preliminary estimate based on your selected scope and current exchange rates. Final project pricing, timeline, and deliverables are subject to technical discovery and formal admin approval.',
    },
    projectTypes: { type: [PricingCatalogItemSchema], default: [] },
    features: { type: [PricingCatalogItemSchema], default: [] },
    integrations: { type: [PricingCatalogItemSchema], default: [] },
    complexityLevels: { type: [PricingMultiplierTierSchema], default: [] },
    scaleLevels: { type: [PricingMultiplierTierSchema], default: [] },
    extraServices: { type: [PricingCatalogItemSchema], default: [] },
    currencies: { type: [CurrencyRuleSchema], default: [] },
    countries: { type: [SupportedCountrySchema], default: [] },
  },
  { timestamps: true }
);

export const PricingConfig = (mongoose.models.PricingConfig as mongoose.Model<IPricingConfig>) || mongoose.model<IPricingConfig>('PricingConfig', PricingConfigSchema);
