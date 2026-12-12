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
  setActive: z.boolean().optional().default(true),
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
