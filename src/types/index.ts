export type SectionId =
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'testimonials'
  | 'quote'
  | 'contact';

export interface WallpaperItem {
  id: string;
  name: string;
  url: string;
  isPreset: boolean;
  publicId?: string;
  mediaType?: 'image' | 'video';
  sizeBytes?: number;
}

export interface TerminalTheme {
  bgColor: string;
  bgOpacity: number;
  blurPx: number;
  borderRadius: number;
  accentColor: string;
  textColor: string;
}

export interface VisibleSections {
  about: boolean;
  experience: boolean;
  projects: boolean;
  skills: boolean;
  education: boolean;
  testimonials: boolean;
  quote: boolean;
  contact: boolean;
}

export type DockStyle = 'macos' | 'windows' | 'ubuntu' | 'minimal' | 'cyber';
export type DockPosition = 'bottom' | 'top' | 'left' | 'right';
export type DockWidthMode = 'fit' | 'full';
export type DockLayoutMode = 'floating' | 'fixed';

export interface DockConfig {
  style: DockStyle;
  position: DockPosition;
  widthMode: DockWidthMode;
  layoutMode: DockLayoutMode;
  borderRadius: number;
  bgColor: string;
  bgOpacity: number;
  blurPx: number;
  showLabels: boolean;
}

export interface TopBarConfig {
  bgColor: string;
  bgOpacity: number;
  blurPx: number;
  borderRadius: number;
  paddingY: number;
  floating: boolean;
  textColor: string;
  showBattery: boolean;
  showWifi: boolean;
  showTemperature: boolean;
  temperatureText: string;
  showDateTime: boolean;
  showTimezone: boolean;
  locationLabel: string;
}

export type SeoRobotsDirective =
  | 'index, follow'
  | 'noindex, nofollow'
  | 'index, nofollow'
  | 'noindex, follow';

export type SeoTwitterCard = 'summary' | 'summary_large_image';

export interface SeoConfig {
  tabTitle: string;
  faviconUrl: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  author: string;
  ogImageUrl: string;
  canonicalUrl: string;
  themeColor: string;
  robots: SeoRobotsDirective;
  twitterCard: SeoTwitterCard;
  twitterHandle: string;
  googleSiteVerification?: string;
  bingSiteVerification?: string;
}

export interface SiteConfig {
  _id?: string;
  logoText: string;
  logoIcon: string;
  logoImageUrl: string;
  username: string;
  hostname: string;
  workspaceLabel: string;
  visibleSections: VisibleSections;
  theme: TerminalTheme;
  dock: DockConfig;
  topBar: TopBarConfig;
  seo: SeoConfig;
  activeWallpaperId: string;
  wallpapers: WallpaperItem[];
}

export interface CustomToolItem {
  id: string;
  name: string;
  logoUrl: string;
  logoPublicId: string;
  visible: boolean;
}

export interface AboutData {
  _id?: string;
  fullName: string;
  jobTitle: string;
  focusOn: string;
  stack: string;
  location: string;
  availableForRemote: boolean;
  remoteStatusText: string;
  experienceYears: string;
  githubUrl: string;
  linkedinUrl: string;
  resumeUrl: string;
  resumeFileName: string;
  avatarUrl: string;
  monogram: string;
  tools: string[];
  customTools: CustomToolItem[];
}

export interface ExperienceItem {
  _id: string;
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
  highlights: string[];
  techStack: string[];
  order: number;
}

export interface ProjectGalleryItem {
  url: string;
  caption?: string;
  publicId?: string;
}

export interface ProjectItem {
  _id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl: string;
  videoUrl: string;
  gallery: ProjectGalleryItem[];
  techTags: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  year: string;
  order: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
}

export interface SkillEntry {
  name: string;
  level: 'Core' | 'Advanced' | 'Proficient';
}

export interface SkillGroupItem {
  _id: string;
  category: string;
  icon: string;
  skills: SkillEntry[];
  order: number;
}

export interface EducationItem {
  _id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  description: string;
  highlights: string[];
  order: number;
}

export type TestimonialType = 'recommendation' | 'feedback';

export interface TestimonialItem {
  _id: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  type?: TestimonialType;
  avatarUrl: string;
  order: number;
}

export interface TestimonialInviteItem {
  _id: string;
  token: string;
  label: string;
  active: boolean;
  usedCount: number;
  maxUses: number;
  createdAt: string;
}

export interface SocialLinkItem {
  platform: string;
  label: string;
  url: string;
}

export interface ContactInfoData {
  _id?: string;
  email: string;
  phone: string;
  location: string;
  availabilityText: string;
  available: boolean;
  responseTime: string;
  socials: SocialLinkItem[];
}

export interface ContactMessageItem {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PortfolioBundle {
  config: SiteConfig;
  about: AboutData;
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroupItem[];
  education: EducationItem[];
  testimonials: TestimonialItem[];
  contact: ContactInfoData;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor';
}

export interface AdminThemeColors {
  bgBase: string;
  bgSidebar: string;
  bgCard: string;
  bgInput: string;
  borderColor: string;
  primaryColor: string;
  primaryText: string;
  textPrimary: string;
  textMuted: string;
}

export interface AdminThemeItem {
  _id: string;
  name: string;
  isPreset: boolean;
  isActive: boolean;
  colors: AdminThemeColors;
  createdAt?: string;
  updatedAt?: string;
}

export interface LocalTerminalPrefs {
  theme?: TerminalTheme;
  dock?: DockConfig;
  topBar?: TopBarConfig;
  activeWallpaperId?: string;
  lastSection?: SectionId;
  windowWidthVw?: number;
}

// ============================================================================
// Regional Pricing & Quotation Engine Types
// ============================================================================

export type RoundingMode = 'nearest' | 'ceil' | 'floor';
export type CountryRegion = 'egypt' | 'gcc' | 'other';
export type QuotationStatus = 'pending' | 'under_review' | 'approved' | 'rejected';

export type PreferredContactMethod =
  | 'whatsapp'
  | 'email'
  | 'online_meeting'
  | 'phone_call';

export interface QuotationReferenceLink {
  label: string;
  url: string;
}

export interface QuotationReferenceImage {
  url: string;
  fileName: string;
  bytes?: number;
}

export interface QuotationBriefDocument {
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

export interface PricingCatalogItem {
  id: string;
  name: string;
  description: string;
  estimatedHours: number;
  priceUsd?: number;
  category?: string;
  enabled: boolean;
}

export interface PublicPricingCatalogItem {
  id: string;
  name: string;
  description: string;
  estimatedHours: number;
  priceUsd: number;
  category?: string;
  enabled: boolean;
}

export interface PricingUpdatedBy {
  adminId: string;
  name: string;
  email: string;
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
  lastUpdatedBy: PricingUpdatedBy;
  defaults: {
    baseHourlyRateUsd: number;
    baseCurrency: 'USD';
    productiveHoursPerDay: number;
    workingDaysPerWeek: number;
  };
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

export interface PricingMultiplierTier {
  id: string;
  name: string;
  description: string;
  multiplierPercent: number;
  enabled: boolean;
}

export interface CurrencyRule {
  code: string;
  name: string;
  symbol: string;
  enabled: boolean;
  decimals: number;
  roundToNearest: number;
  roundingMode: RoundingMode;
}

export interface SupportedCountry {
  code: string;
  name: string;
  region: CountryRegion;
  currencyCode: string;
  enabled: boolean;
}

export interface PublicCountryOption {
  code: string;
  name: string;
  region: CountryRegion;
  currencyCode: string;
  currencySymbol: string;
  currencyName: string;
  fallbackToUsd: boolean;
  regionalDiscountEligible: boolean;
}

export interface PublicPricingCatalog {
  baseCurrency: 'USD';
  pricingSettings: PublicPricingSettings;
  regionalDiscountEnabled: boolean;
  egyptDiscountPercent: number;
  disclaimerText: string;
  projectTypes: PublicPricingCatalogItem[];
  features: PublicPricingCatalogItem[];
  integrations: PublicPricingCatalogItem[];
  complexityLevels: PricingMultiplierTier[];
  scaleLevels: PricingMultiplierTier[];
  extraServices: PublicPricingCatalogItem[];
  countries: PublicCountryOption[];
  currencies: CurrencyRule[];
  exchangeRateStatus: {
    available: boolean;
    provider: string;
    fetchedAt: string | null;
    isStale: boolean;
    staleWarning: string;
  };
}

export interface PricingConfigData {
  _id?: string;
  singletonKey?: 'global';
  baseHourlyRateUsd: number;
  baseCurrency: 'USD';
  productiveHoursPerDay: number;
  workingDaysPerWeek: number;
  pricingSettingsUpdatedAt?: string;
  lastUpdatedBy?: PricingUpdatedBy;
  egyptDiscountPercent: number;
  regionalDiscountEnabled: boolean;
  cacheDurationHours: number;
  disclaimerText: string;
  projectTypes: PricingCatalogItem[];
  features: PricingCatalogItem[];
  integrations: PricingCatalogItem[];
  complexityLevels: PricingMultiplierTier[];
  scaleLevels: PricingMultiplierTier[];
  extraServices: PricingCatalogItem[];
  currencies: CurrencyRule[];
  countries: SupportedCountry[];
  updatedAt?: string;
}

export interface ExchangeRateAdminStatus {
  provider: string;
  hasApiKeyConfigured: boolean;
  hasCachedRates: boolean;
  fetchedAt: string | null;
  providerUpdatedAt: string;
  cacheExpiresAt: string | null;
  isStale: boolean;
  staleWarning: string;
  lastError: string;
  rates: Record<string, number>;
}

export interface CalculatedLineItem {
  id: string;
  name: string;
  estimatedHours?: number;
  priceUsd: number;
}

export interface CalculatedTier {
  id: string;
  name: string;
  multiplierPercent: number;
  adjustmentHours?: number;
  adjustmentUsd: number;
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

export interface QuotationItem {
  _id: string;
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  preferredContactMethod?: PreferredContactMethod;
  company: string;
  projectNotes: string;
  preferredTimeline: string;
  referenceLinks?: QuotationReferenceLink[];
  referenceImages?: QuotationReferenceImage[];
  briefDocument?: QuotationBriefDocument | null;
  countryCode: string;
  countryName: string;
  region: CountryRegion;
  currencyCode: string;
  currencySymbol: string;
  currencyFallbackToUsd: boolean;
  projectType: CalculatedLineItem;
  features: CalculatedLineItem[];
  integrations: CalculatedLineItem[];
  complexity: CalculatedTier;
  scale: CalculatedTier;
  extraServices: CalculatedLineItem[];
  pricingSnapshot?: PricingSnapshot;
  effortEstimate?: EffortEstimate;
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
    roundingRule: {
      decimals: number;
      roundToNearest: number;
      roundingMode: RoundingMode;
    };
  };
  disclaimerAcknowledged: boolean;
  status: QuotationStatus;
  deliveryStage?: DeliveryStage;
  deliveryProgressPercent?: number;
  deliveryStartDate?: string | null;
  expectedDeliveryDate?: string | null;
  clientStatusNote?: string;
  adminNotes: string;
  approvedFinalPrice?: number | null;
  reviewedAt?: string | null;
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrackedOrderItem {
  id: string;
  name: string;
  estimatedHours: number;
  price: number;
}

export interface TrackedOrderMultiplier {
  id: string;
  name: string;
  multiplierPercent: number;
  price: number;
}

export interface TrackedProjectResult {
  referenceCode: string;
  clientName: string;
  preferredContactMethod?: PreferredContactMethod;
  company: string;
  preferredTimeline: string;
  projectNotes: string;
  referenceLinks?: QuotationReferenceLink[];
  referenceImages?: QuotationReferenceImage[];
  briefDocument?: QuotationBriefDocument | null;
  status: QuotationStatus;
  deliveryStage: DeliveryStage;
  deliveryProgressPercent: number;
  clientStatusNote: string;
  countryName: string;
  currencyCode: string;
  currencySymbol: string;
  decimals: number;
  finalPrice: number;
  priceApprovedOverride: boolean;
  orderItems: {
    projectType: TrackedOrderItem;
    features: TrackedOrderItem[];
    integrations: TrackedOrderItem[];
    complexity: TrackedOrderMultiplier;
    scale: TrackedOrderMultiplier;
    extraServices: TrackedOrderItem[];
  };
  timeline: {
    submittedAt: string;
    updatedAt: string;
    deliveryStartDate: string | null;
    expectedDeliveryDate: string | null;
    totalEstimatedHours: number;
    expectedDurationDays: number;
    expectedDurationWeeks: number;
    daysLeft: number | null;
    isOverdue: boolean;
    countdownLabel: string;
  };
}
