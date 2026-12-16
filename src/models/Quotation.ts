import mongoose, { Document, Schema } from 'mongoose';
import { CountryRegion, RoundingMode } from './PricingConfig';

export type QuotationStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

export type PreferredContactMethod =
  | 'whatsapp'
  | 'email'
  | 'online_meeting'
  | 'phone_call';

export interface IQuotationReferenceLink {
  label: string;
  url: string;
}

export interface IQuotationReferenceImage {
  url: string;
  fileName: string;
  bytes?: number;
}

export interface IQuotationBriefDocument {
  url: string;
  fileName: string;
  mimeType: string;
  bytes: number;
}

export type DeliveryStage =
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'in_progress'
  | 'testing_qa'
  | 'delivered'
  | 'rejected';

export interface IQuotationLineItemSnapshot {
  id: string;
  name: string;
  estimatedHours: number;
  priceUsd: number;
}

export interface IQuotationTierSnapshot {
  id: string;
  name: string;
  multiplierPercent: number;
  adjustmentHours: number;
  adjustmentUsd: number;
}

export interface IQuotationPricingSnapshot {
  hourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
}

export interface IQuotationEffortEstimate {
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

export interface IQuotation extends Document {
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  preferredContactMethod: PreferredContactMethod;
  company: string;
  projectNotes: string;
  preferredTimeline: string;
  referenceLinks: IQuotationReferenceLink[];
  referenceImages: IQuotationReferenceImage[];
  briefDocument?: IQuotationBriefDocument | null;
  countryCode: string;
  countryName: string;
  region: CountryRegion;
  currencyCode: string;
  currencySymbol: string;
  currencyFallbackToUsd: boolean;
  projectType: IQuotationLineItemSnapshot;
  features: IQuotationLineItemSnapshot[];
  integrations: IQuotationLineItemSnapshot[];
  complexity: IQuotationTierSnapshot;
  scale: IQuotationTierSnapshot;
  extraServices: IQuotationLineItemSnapshot[];
  pricingSnapshot: IQuotationPricingSnapshot;
  effortEstimate: IQuotationEffortEstimate;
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
    exchangeRateTimestamp: Date;
    exchangeRateProvider: string;
    isStaleRate: boolean;
    staleRateWarning: string;
    convertedPrice: number;
    regionalDiscountApplied: boolean;
    regionalDiscountPercent: number;
    regionalDiscountAmount: number;
    priceAfterDiscount: number;
    finalPrice: number;
    roundingRule: {
      decimals: number;
      roundToNearest: number;
      roundingMode: RoundingMode;
    };
  };
  disclaimerAcknowledged: boolean;
  status: QuotationStatus;
  deliveryStage: DeliveryStage;
  deliveryProgressPercent: number;
  deliveryStartDate?: Date | null;
  expectedDeliveryDate?: Date | null;
  clientStatusNote: string;
  adminNotes: string;
  approvedFinalPrice?: number | null;
  reviewedAt?: Date | null;
  reviewedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LineItemSnapshotSchema = new Schema<IQuotationLineItemSnapshot>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    estimatedHours: { type: Number, default: 0 },
    priceUsd: { type: Number, required: true },
  },
  { _id: false }
);

const TierSnapshotSchema = new Schema<IQuotationTierSnapshot>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    multiplierPercent: { type: Number, required: true },
    adjustmentHours: { type: Number, default: 0 },
    adjustmentUsd: { type: Number, required: true },
  },
  { _id: false }
);

const PricingSnapshotSchema = new Schema<IQuotationPricingSnapshot>(
  {
    hourlyRateUsd: { type: Number, required: true },
    baseCurrency: { type: String, enum: ['USD'], default: 'USD' },
    productiveHoursPerDay: { type: Number, required: true },
    workingDaysPerWeek: { type: Number, required: true },
  },
  { _id: false }
);

const EffortEstimateSchema = new Schema<IQuotationEffortEstimate>(
  {
    baseHours: { type: Number, required: true },
    featuresHours: { type: Number, required: true },
    integrationsHours: { type: Number, required: true },
    coreHours: { type: Number, required: true },
    complexityAdjustmentHours: { type: Number, required: true },
    scaleAdjustmentHours: { type: Number, required: true },
    extraServicesHours: { type: Number, required: true },
    totalEstimatedHours: { type: Number, required: true },
    estimatedWorkingDays: { type: Number, required: true },
    estimatedWeeks: { type: Number, required: true },
  },
  { _id: false }
);

const ReferenceLinkSchema = new Schema<IQuotationReferenceLink>(
  {
    label: { type: String, default: '', trim: true },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const ReferenceImageSchema = new Schema<IQuotationReferenceImage>(
  {
    url: { type: String, required: true, trim: true },
    fileName: { type: String, default: '', trim: true },
    bytes: { type: Number, default: 0 },
  },
  { _id: false }
);

const BriefDocumentSchema = new Schema<IQuotationBriefDocument>(
  {
    url: { type: String, required: true, trim: true },
    fileName: { type: String, required: true, trim: true },
    mimeType: { type: String, default: 'application/pdf', trim: true },
    bytes: { type: Number, default: 0 },
  },
  { _id: false }
);

const QuotationSchema = new Schema<IQuotation>(
  {
    referenceCode: { type: String, required: true, unique: true, index: true },
    clientName: { type: String, required: true, trim: true },
    clientEmail: { type: String, required: true, trim: true, lowercase: true },
    clientPhone: { type: String, default: '', trim: true },
    preferredContactMethod: {
      type: String,
      enum: ['whatsapp', 'email', 'online_meeting', 'phone_call'],
      default: 'whatsapp',
    },
    company: { type: String, default: '', trim: true },
    projectNotes: { type: String, default: '', trim: true },
    preferredTimeline: { type: String, default: '', trim: true },
    referenceLinks: { type: [ReferenceLinkSchema], default: [] },
    referenceImages: { type: [ReferenceImageSchema], default: [] },
    briefDocument: { type: BriefDocumentSchema, default: null },
    countryCode: { type: String, required: true, uppercase: true },
    countryName: { type: String, required: true },
    region: { type: String, enum: ['egypt', 'gcc', 'other'], required: true },
    currencyCode: { type: String, required: true, uppercase: true },
    currencySymbol: { type: String, required: true },
    currencyFallbackToUsd: { type: Boolean, default: false },
    projectType: { type: LineItemSnapshotSchema, required: true },
    features: { type: [LineItemSnapshotSchema], default: [] },
    integrations: { type: [LineItemSnapshotSchema], default: [] },
    complexity: { type: TierSnapshotSchema, required: true },
    scale: { type: TierSnapshotSchema, required: true },
    extraServices: { type: [LineItemSnapshotSchema], default: [] },
    pricingSnapshot: { type: PricingSnapshotSchema, required: true },
    effortEstimate: { type: EffortEstimateSchema, required: true },
    usdBreakdown: {
      basePriceUsd: { type: Number, required: true },
      featuresUsd: { type: Number, required: true },
      integrationsUsd: { type: Number, required: true },
      coreSubtotalUsd: { type: Number, required: true },
      complexityAdjustmentUsd: { type: Number, required: true },
      scaleAdjustmentUsd: { type: Number, required: true },
      extraServicesUsd: { type: Number, required: true },
      subtotalUsd: { type: Number, required: true },
    },
    conversion: {
      exchangeRate: { type: Number, required: true },
      exchangeRateTimestamp: { type: Date, required: true },
      exchangeRateProvider: { type: String, required: true },
      isStaleRate: { type: Boolean, default: false },
      staleRateWarning: { type: String, default: '' },
      convertedPrice: { type: Number, required: true },
      regionalDiscountApplied: { type: Boolean, default: false },
      regionalDiscountPercent: { type: Number, default: 0 },
      regionalDiscountAmount: { type: Number, default: 0 },
      priceAfterDiscount: { type: Number, required: true },
      finalPrice: { type: Number, required: true },
      roundingRule: {
        decimals: { type: Number, required: true },
        roundToNearest: { type: Number, required: true },
        roundingMode: { type: String, enum: ['nearest', 'ceil', 'floor'], required: true },
      },
    },
    disclaimerAcknowledged: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'approved', 'rejected'],
      default: 'pending',
    },
    deliveryStage: {
      type: String,
      enum: [
        'submitted',
        'under_review',
        'approved',
        'in_progress',
        'testing_qa',
        'delivered',
        'rejected',
      ],
      default: 'submitted',
    },
    deliveryProgressPercent: {
      type: Number,
      default: 10,
      min: 0,
      max: 100,
    },
    deliveryStartDate: { type: Date, default: null },
    expectedDeliveryDate: { type: Date, default: null },
    clientStatusNote: { type: String, default: '', trim: true },
    adminNotes: { type: String, default: '', trim: true },
    approvedFinalPrice: { type: Number, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Quotation = (mongoose.models.Quotation as mongoose.Model<IQuotation>) || mongoose.model<IQuotation>('Quotation', QuotationSchema);
