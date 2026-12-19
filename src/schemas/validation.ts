import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/'),
    'Must be a valid http(s) URL or relative path'
  )
  .default('');

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const seoConfigSchema = z.object({
  tabTitle: z.string().trim().min(1, 'Browser tab title is required').max(100),
  faviconUrl: optionalUrl,
  metaTitle: z.string().trim().max(120).default(''),
  metaDescription: z.string().trim().max(320).default(''),
  keywords: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  author: z.string().trim().max(100).default(''),
  ogImageUrl: optionalUrl,
  canonicalUrl: optionalUrl,
  themeColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color')
    .default('#020617'),
  robots: z
    .enum(['index, follow', 'noindex, nofollow', 'index, nofollow', 'noindex, follow'])
    .default('index, follow'),
  twitterCard: z.enum(['summary', 'summary_large_image']).default('summary_large_image'),
  twitterHandle: z.string().trim().max(50).default(''),
  googleSiteVerification: z.string().trim().max(200).optional().default(''),
  bingSiteVerification: z.string().trim().max(200).optional().default(''),
});

export const siteConfigSchema = z.object({
  logoText: z.string().trim().min(1, 'Logo text is required').max(40),
  logoIcon: z.string().trim().max(40).default('Terminal'),
  logoImageUrl: optionalUrl,
  username: z
    .string()
    .trim()
    .min(1, 'Terminal username is required')
    .max(30)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Only letters, numbers, dots, underscores, and hyphens'),
  hostname: z
    .string()
    .trim()
    .min(1, 'Terminal hostname is required')
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, 'Only letters, numbers, dots, underscores, and hyphens'),
  workspaceLabel: z.string().trim().min(1, 'Workspace label is required').max(50),
  visibleSections: z.object({
    about: z.boolean().default(true),
    experience: z.boolean().default(true),
    projects: z.boolean().default(true),
    skills: z.boolean().default(true),
    education: z.boolean().default(true),
    testimonials: z.boolean().default(true),
    quote: z.boolean().default(true),
    contact: z.boolean().default(true),
  }),
  theme: z.object({
    bgColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color (e.g. #0b101b)'),
    bgOpacity: z.number().min(0.4).max(1),
    blurPx: z.number().min(0).max(40),
    borderRadius: z.number().min(0).max(32),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color'),
    textColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color'),
  }),
  dock: z
    .object({
      style: z.enum(['macos', 'windows', 'ubuntu', 'minimal', 'cyber']).default('macos'),
      position: z.enum(['bottom', 'top', 'left', 'right']).default('bottom'),
      widthMode: z.enum(['fit', 'full']).default('fit'),
      layoutMode: z.enum(['floating', 'fixed']).default('floating'),
      borderRadius: z.number().min(0).max(32).default(18),
      bgColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color')
        .default('#020617'),
      bgOpacity: z.number().min(0.2).max(1).default(0.75),
      blurPx: z.number().min(0).max(40).default(24),
      showLabels: z.boolean().default(false),
    })
    .optional(),
  topBar: z
    .object({
      bgColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color')
        .default('#020617'),
      bgOpacity: z.number().min(0.2).max(1).default(0.68),
      blurPx: z.number().min(0).max(40).default(20),
      borderRadius: z.number().min(0).max(24).default(0),
      paddingY: z.number().min(4).max(20).default(8),
      floating: z.boolean().default(false),
      textColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid hex color')
        .default('#e2e8f0'),
      showBattery: z.boolean().default(true),
      showWifi: z.boolean().default(true),
      showTemperature: z.boolean().default(true),
      temperatureText: z.string().trim().max(30).default('22°C'),
      showDateTime: z.boolean().default(true),
      showTimezone: z.boolean().default(true),
      locationLabel: z.string().trim().max(60).default('San Francisco'),
    })
    .optional(),
  seo: seoConfigSchema.optional(),
  activeWallpaperId: z.string().trim().min(1),
  wallpapers: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1).max(80),
        url: z.string().min(1),
        isPreset: z.boolean().default(false),
        publicId: z.string().optional().default(''),
        mediaType: z.enum(['image', 'video']).optional().default('image'),
        sizeBytes: z.number().min(0).optional().default(0),
      })
    )
    .min(1),
});

export const wallpaperCreateSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1, 'Wallpaper name is required').max(80),
  url: z.string().trim().min(1, 'Wallpaper URL is required'),
  publicId: z.string().trim().optional().default(''),
  mediaType: z.enum(['image', 'video']).optional().default('image'),
  sizeBytes: z.number().min(0).optional().default(0),
  setActive: z.boolean().optional().default(true),
});

export const appearancePatchSchema = z.object({
  theme: siteConfigSchema.shape.theme.optional(),
  dock: siteConfigSchema.shape.dock,
  topBar: siteConfigSchema.shape.topBar,
  activeWallpaperId: z.string().trim().min(1).optional(),
});

export const customToolSchema = z.object({
  id: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1, 'Tool name is required').max(60),
  logoUrl: optionalUrl,
  logoPublicId: z.string().trim().max(260).optional().default(''),
  visible: z.boolean().default(true),
});

export const aboutSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  jobTitle: z.string().trim().min(2, 'Job title is required').max(140),
  focusOn: z.string().trim().min(2, 'Focus area is required').max(220),
  stack: z.string().trim().min(2, 'Core stack is required').max(260),
  location: z.string().trim().min(2, 'Location is required').max(120),
  availableForRemote: z.boolean().default(true),
  remoteStatusText: z.string().trim().min(2, 'Remote availability text is required').max(120),
  experienceYears: z.string().trim().min(1, 'Experience duration is required').max(40),
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  resumeUrl: optionalUrl,
  resumeFileName: z.string().trim().max(160).default(''),
  avatarUrl: optionalUrl,
  monogram: z.string().trim().min(1, 'Monogram is required').max(6).default('DEV'),
  tools: z.array(z.string().trim().min(1)).default([]),
  customTools: z.array(customToolSchema).optional().default([]),
});

export const experienceSchema = z.object({
  role: z.string().trim().min(2, 'Role title is required').max(120),
  company: z.string().trim().min(2, 'Company name is required').max(120),
  location: z.string().trim().max(100).default('Remote'),
  startDate: z.string().trim().min(2, 'Start date is required').max(40),
  endDate: z.string().trim().max(40).default(''),
  current: z.boolean().default(false),
  description: z.string().trim().min(10, 'Description is required'),
  highlights: z.array(z.string().trim().min(1)).default([]),
  techStack: z.array(z.string().trim().min(1)).default([]),
  order: z.number().int().min(0).optional(),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2, 'Project title is required').max(120),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  summary: z.string().trim().min(10, 'Summary must be at least 10 characters').max(400),
  content: z.string().trim().min(10, 'Case study details are required'),
  thumbnailUrl: optionalUrl,
  videoUrl: optionalUrl,
  gallery: z
    .array(
      z.object({
        url: z.string().min(1, 'Image URL is required'),
        caption: z.string().optional().default(''),
        publicId: z.string().optional().default(''),
      })
    )
    .default([]),
  techTags: z.array(z.string().trim().min(1)).min(1, 'Add at least one technology tag'),
  liveUrl: optionalUrl,
  repoUrl: optionalUrl,
  featured: z.boolean().default(false),
  year: z.string().trim().max(20).default('2026'),
  order: z.number().int().min(0).optional(),
  seoTitle: z.string().trim().max(120).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
  seoKeywords: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
});

export const skillGroupSchema = z.object({
  category: z.string().trim().min(2, 'Category name is required').max(80),
  icon: z.string().trim().max(40).default('Code2'),
  skills: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Skill name is required'),
        level: z.enum(['Core', 'Advanced', 'Proficient']).default('Advanced'),
      })
    )
    .min(1, 'Add at least one skill'),
  order: z.number().int().min(0).optional(),
});

export const educationSchema = z.object({
  degree: z.string().trim().min(2, 'Degree or credential is required').max(140),
  institution: z.string().trim().min(2, 'Institution name is required').max(140),
  location: z.string().trim().max(120).default(''),
  startDate: z.string().trim().min(2, 'Start date is required').max(40),
  endDate: z.string().trim().min(2, 'End date is required').max(40),
  description: z.string().trim().default(''),
  highlights: z.array(z.string().trim().min(1)).default([]),
  order: z.number().int().min(0).optional(),
});

export const testimonialSchema = z.object({
  name: z.string().trim().min(2, 'Author name is required').max(100),
  role: z.string().trim().min(2, 'Author role is required').max(100),
  company: z.string().trim().min(1, 'Company is required').max(100),
  quote: z.string().trim().min(10, 'Quote must be at least 10 characters').max(1500),
  type: z.enum(['recommendation', 'feedback']).default('recommendation'),
  avatarUrl: optionalUrl,
  order: z.number().int().min(0).optional(),
});

export const testimonialInviteCreateSchema = z.object({
  label: z.string().trim().max(100).optional().default('Client / Manager Invite'),
  maxUses: z.number().int().min(0).max(100).optional().default(1),
});

export const contactInfoSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().max(50).default(''),
  location: z.string().trim().min(2, 'Location is required').max(120),
  availabilityText: z.string().trim().min(2, 'Availability text is required').max(180),
  available: z.boolean().default(true),
  responseTime: z.string().trim().max(120).default('Usually replies within 24 hours'),
  socials: z
    .array(
      z.object({
        platform: z.string().trim().min(1),
        label: z.string().trim().min(1),
        url: z.string().trim().url('Social link must be a valid URL'),
      })
    )
    .default([]),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(160),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
});

export const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, 'Provide ordered item IDs'),
});

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a valid 6-digit hex color');

export const adminThemeSchema = z.object({
  name: z.string().trim().min(2, 'Theme name must be at least 2 characters').max(50),
  activate: z.boolean().optional().default(true),
  colors: z.object({
    bgBase: hexColor,
    bgSidebar: hexColor,
    bgCard: hexColor,
    bgInput: hexColor,
    borderColor: hexColor,
    primaryColor: hexColor,
    primaryText: hexColor,
    textPrimary: hexColor,
    textMuted: hexColor,
  }),
});

const pricingCatalogItemSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, 'Item ID is required')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'ID must contain lowercase letters, numbers, or hyphens'),
  name: z.string().trim().min(2, 'Item name is required').max(120),
  description: z.string().trim().max(260).default(''),
  estimatedHours: z
    .number({ invalid_type_error: 'Estimated hours must be a valid number' })
    .refine((v) => Number.isFinite(v), 'Estimated hours must be a finite number')
    .refine((v) => v >= 0, 'Estimated hours must be 0 or greater')
    .refine((v) => v <= 100_000, 'Estimated hours cannot exceed 100,000'),
  category: z.string().trim().max(60).optional().default(''),
  enabled: z.boolean().default(true),
});

export const pricingSettingsUpdateSchema = z.object({
  baseHourlyRateUsd: z
    .number({
      required_error: 'Base hourly rate is required',
      invalid_type_error: 'Base hourly rate must be a valid number',
    })
    .refine((v) => Number.isFinite(v), 'Base hourly rate must be a valid number')
    .refine((v) => v > 0, 'Base hourly rate must be greater than $0')
    .refine((v) => v <= 10_000, 'Base hourly rate cannot exceed $10,000/hr'),
  baseCurrency: z.literal('USD').default('USD'),
  productiveHoursPerDay: z
    .number({
      required_error: 'Productive hours per day is required',
      invalid_type_error: 'Productive hours per day must be a valid number',
    })
    .refine((v) => Number.isFinite(v), 'Productive hours per day must be a valid number')
    .refine((v) => v >= 1, 'Productive hours per day must be at least 1 hour')
    .refine((v) => v <= 24, 'Productive hours per day cannot exceed 24 hours'),
  workingDaysPerWeek: z
    .number({
      required_error: 'Working days per week is required',
      invalid_type_error: 'Working days per week must be a valid number',
    })
    .int('Working days per week must be a whole number')
    .min(1, 'Working days per week must be at least 1 day')
    .max(7, 'Working days per week cannot exceed 7 days'),
});

const pricingMultiplierTierSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1, 'Tier ID is required')
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'ID must contain lowercase letters, numbers, or hyphens'),
  name: z.string().trim().min(2, 'Tier name is required').max(100),
  description: z.string().trim().max(260).default(''),
  multiplierPercent: z.number().min(0, 'Multiplier must be 0% or more').max(300),
  enabled: z.boolean().default(true),
});

const currencyRuleSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Use a 3-letter ISO currency code (e.g. USD, EGP, AED)'),
  name: z.string().trim().min(2, 'Currency name is required').max(80),
  symbol: z.string().trim().min(1, 'Symbol is required').max(10),
  enabled: z.boolean().default(true),
  decimals: z.number().int().min(0).max(3).default(2),
  roundToNearest: z.number().min(0).max(10000).default(0),
  roundingMode: z.enum(['nearest', 'ceil', 'floor']).default('nearest'),
});

const supportedCountrySchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Country code is required')
    .max(10)
    .regex(/^[A-Z]+$/, 'Use uppercase letters (e.g. EG, AE, OTHER)'),
  name: z.string().trim().min(2, 'Country name is required').max(100),
  region: z.enum(['egypt', 'gcc', 'other']).default('other'),
  currencyCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code'),
  enabled: z.boolean().default(true),
});

export const pricingConfigUpdateSchema = z
  .object({
    baseHourlyRateUsd: z
      .number({ invalid_type_error: 'Base hourly rate must be a valid number' })
      .refine((v) => Number.isFinite(v) && v > 0, 'Base hourly rate must be greater than $0')
      .refine((v) => v <= 10_000, 'Base hourly rate cannot exceed $10,000/hr')
      .optional(),
    baseCurrency: z.literal('USD').default('USD'),
    productiveHoursPerDay: z
      .number()
      .refine((v) => Number.isFinite(v) && v >= 1 && v <= 24, 'Productive hours per day must be between 1 and 24')
      .optional(),
    workingDaysPerWeek: z
      .number()
      .int('Working days per week must be a whole number')
      .min(1, 'Working days per week must be at least 1 day')
      .max(7, 'Working days per week cannot exceed 7 days')
      .optional(),
    egyptDiscountPercent: z
      .number()
      .min(0, 'Discount cannot be negative')
      .max(90, 'Discount cannot exceed 90%'),
    regionalDiscountEnabled: z.boolean(),
    cacheDurationHours: z
      .number()
      .int('Cache duration must be a whole number of hours')
      .min(1, 'Minimum cache duration is 1 hour')
      .max(168, 'Maximum cache duration is 168 hours'),
    disclaimerText: z
      .string()
      .trim()
      .min(10, 'Disclaimer text must be at least 10 characters')
      .max(600),
    projectTypes: z.array(pricingCatalogItemSchema).min(1, 'Add at least one project type'),
    features: z.array(pricingCatalogItemSchema).default([]),
    integrations: z.array(pricingCatalogItemSchema).default([]),
    complexityLevels: z
      .array(pricingMultiplierTierSchema)
      .min(1, 'Add at least one complexity level'),
    scaleLevels: z.array(pricingMultiplierTierSchema).min(1, 'Add at least one scale level'),
    extraServices: z.array(pricingCatalogItemSchema).default([]),
    currencies: z.array(currencyRuleSchema).min(1, 'At least USD currency is required'),
    countries: z.array(supportedCountrySchema).min(1, 'At least one country is required'),
  })
  .superRefine((val, ctx) => {
    const usdCurrency = val.currencies.find((c) => c.code === 'USD');
    if (!usdCurrency || !usdCurrency.enabled) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currencies'],
        message: 'USD base currency must exist and remain enabled.',
      });
    }
    if (!val.projectTypes.some((p) => p.enabled)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['projectTypes'],
        message: 'At least one project type must be enabled.',
      });
    }
    if (!val.complexityLevels.some((c) => c.enabled)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['complexityLevels'],
        message: 'At least one complexity tier must be enabled.',
      });
    }
    if (!val.scaleLevels.some((s) => s.enabled)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scaleLevels'],
        message: 'At least one scale tier must be enabled.',
      });
    }
  });

export const calculateQuoteSchema = z.object({
  countryCode: z.string().trim().toUpperCase().min(2).max(10).default('OTHER'),
  projectTypeId: z.string().trim().min(1, 'Please select a project type'),
  featureIds: z.array(z.string().trim().min(1)).max(50).default([]),
  integrationIds: z.array(z.string().trim().min(1)).max(50).default([]),
  complexityId: z.string().trim().min(1, 'Please select a complexity level'),
  scaleId: z.string().trim().min(1, 'Please select a project scale'),
  extraServiceIds: z.array(z.string().trim().min(1)).max(50).default([]),
});

const quotationReferenceLinkSchema = z.object({
  label: z.string().trim().max(120).optional().default(''),
  url: z
    .string()
    .trim()
    .url('Please enter a valid URL (including https://)')
    .max(500),
});

const quotationReferenceImageSchema = z.object({
  url: z.string().trim().min(1).max(1000),
  fileName: z.string().trim().max(200).optional().default(''),
  bytes: z.number().min(0).max(15 * 1024 * 1024).optional().default(0),
});

const quotationBriefDocumentSchema = z.object({
  url: z.string().trim().min(1).max(1000),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(150).optional().default('application/pdf'),
  bytes: z.number().min(0).max(15 * 1024 * 1024).optional().default(0),
});

export const submitQuotationSchema = calculateQuoteSchema.extend({
  clientName: z.string().trim().min(2, 'Please enter your name').max(120),
  clientEmail: z.string().trim().email('Please enter a valid email address'),
  clientPhone: z.string().trim().max(40).optional().default(''),
  preferredContactMethod: z
    .enum(['whatsapp', 'email', 'online_meeting', 'phone_call'])
    .optional()
    .default('whatsapp'),
  company: z.string().trim().max(120).optional().default(''),
  projectNotes: z.string().trim().max(5000).optional().default(''),
  preferredTimeline: z.string().trim().max(100).optional().default(''),
  referenceLinks: z.array(quotationReferenceLinkSchema).max(10).optional().default([]),
  referenceImages: z.array(quotationReferenceImageSchema).max(6).optional().default([]),
  briefDocument: quotationBriefDocumentSchema.nullable().optional().default(null),
  disclaimerAcknowledged: z
    .boolean()
    .refine((v) => v === true, 'Please acknowledge that this is a preliminary estimate'),
});

export const updateQuotationAdminSchema = z.object({
  status: z.enum(['pending', 'under_review', 'approved', 'rejected']).optional(),
  deliveryStage: z
    .enum([
      'submitted',
      'under_review',
      'approved',
      'in_progress',
      'testing_qa',
      'delivered',
      'rejected',
    ])
    .optional(),
  deliveryProgressPercent: z.number().min(0).max(100).optional(),
  deliveryStartDate: z.string().trim().nullable().optional(),
  expectedDeliveryDate: z.string().trim().nullable().optional(),
  clientStatusNote: z.string().trim().max(1000).optional(),
  adminNotes: z.string().trim().max(3000).optional(),
  approvedFinalPrice: z.number().min(0).max(100_000_000).nullable().optional(),
});
