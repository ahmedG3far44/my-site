import mongoose, { Document, Schema } from 'mongoose';

export type DockStyle = 'macos' | 'windows' | 'ubuntu' | 'minimal' | 'cyber';
export type DockPosition = 'bottom' | 'top' | 'left' | 'right';
export type DockWidthMode = 'fit' | 'full';
export type DockLayoutMode = 'floating' | 'fixed';

export interface IWallpaperItem {
  id: string;
  name: string;
  url: string;
  isPreset: boolean;
  publicId?: string;
  mediaType?: 'image' | 'video';
  sizeBytes?: number;
}

export interface IDockConfig {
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

export interface ITopBarConfig {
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

export interface ISeoConfig {
  tabTitle: string;
  faviconUrl: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  author: string;
  ogImageUrl: string;
  canonicalUrl: string;
  themeColor: string;
  robots: 'index, follow' | 'noindex, nofollow' | 'index, nofollow' | 'noindex, follow';
  twitterCard: 'summary' | 'summary_large_image';
  twitterHandle: string;
  googleSiteVerification?: string;
  bingSiteVerification?: string;
}

export interface ISiteConfig extends Document {
  logoText: string;
  logoIcon: string;
  logoImageUrl: string;
  username: string;
  hostname: string;
  workspaceLabel: string;
  visibleSections: {
    about: boolean;
    experience: boolean;
    projects: boolean;
    skills: boolean;
    education: boolean;
    testimonials: boolean;
    quote: boolean;
    contact: boolean;
  };
  theme: {
    bgColor: string;
    bgOpacity: number;
    blurPx: number;
    borderRadius: number;
    accentColor: string;
    textColor: string;
  };
  dock: IDockConfig;
  topBar: ITopBarConfig;
  seo: ISeoConfig;
  activeWallpaperId: string;
  wallpapers: IWallpaperItem[];
  updatedAt: Date;
}

const WallpaperSchema = new Schema<IWallpaperItem>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    isPreset: { type: Boolean, default: false },
    publicId: { type: String, default: '' },
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
    sizeBytes: { type: Number, default: 0 },
  },
  { _id: false }
);

const SiteConfigSchema = new Schema<ISiteConfig>(
  {
    logoText: { type: String, default: 'alex.sh' },
    logoIcon: { type: String, default: 'Terminal' },
    logoImageUrl: { type: String, default: '' },
    username: { type: String, default: 'alex' },
    hostname: { type: String, default: 'workstation' },
    workspaceLabel: { type: String, default: 'Portfolio OS v2.4' },
    visibleSections: {
      about: { type: Boolean, default: true },
      experience: { type: Boolean, default: true },
      projects: { type: Boolean, default: true },
      skills: { type: Boolean, default: true },
      education: { type: Boolean, default: true },
      testimonials: { type: Boolean, default: true },
      quote: { type: Boolean, default: true },
      contact: { type: Boolean, default: true },
    },
    theme: {
      bgColor: { type: String, default: '#0b101b' },
      bgOpacity: { type: Number, default: 0.84, min: 0.4, max: 1 },
      blurPx: { type: Number, default: 18, min: 0, max: 40 },
      borderRadius: { type: Number, default: 16, min: 0, max: 32 },
      accentColor: { type: String, default: '#38bdf8' },
      textColor: { type: String, default: '#e2e8f0' },
    },
    dock: {
      style: {
        type: String,
        enum: ['macos', 'windows', 'ubuntu', 'minimal', 'cyber'],
        default: 'macos',
      },
      position: {
        type: String,
        enum: ['bottom', 'top', 'left', 'right'],
        default: 'bottom',
      },
      widthMode: {
        type: String,
        enum: ['fit', 'full'],
        default: 'fit',
      },
      layoutMode: {
        type: String,
        enum: ['floating', 'fixed'],
        default: 'floating',
      },
      borderRadius: { type: Number, default: 18, min: 0, max: 32 },
      bgColor: { type: String, default: '#020617' },
      bgOpacity: { type: Number, default: 0.75, min: 0.2, max: 1 },
      blurPx: { type: Number, default: 24, min: 0, max: 40 },
      showLabels: { type: Boolean, default: false },
    },
    topBar: {
      bgColor: { type: String, default: '#020617' },
      bgOpacity: { type: Number, default: 0.68, min: 0.2, max: 1 },
      blurPx: { type: Number, default: 20, min: 0, max: 40 },
      borderRadius: { type: Number, default: 0, min: 0, max: 24 },
      paddingY: { type: Number, default: 8, min: 4, max: 20 },
      floating: { type: Boolean, default: false },
      textColor: { type: String, default: '#e2e8f0' },
      showBattery: { type: Boolean, default: true },
      showWifi: { type: Boolean, default: true },
      showTemperature: { type: Boolean, default: true },
      temperatureText: { type: String, default: '22°C' },
      showDateTime: { type: Boolean, default: true },
      showTimezone: { type: Boolean, default: true },
      locationLabel: { type: String, default: 'San Francisco' },
    },
    seo: {
      tabTitle: { type: String, default: 'Terminal Portfolio OS' },
      faviconUrl: { type: String, default: '' },
      metaTitle: { type: String, default: 'Terminal Portfolio OS — Full-Stack Software Engineer' },
      metaDescription: {
        type: String,
        default:
          'Interactive desktop-style terminal portfolio showcasing full-stack software engineering projects, architecture, skills, and experience.',
      },
      keywords: {
        type: [String],
        default: ['Full-Stack Developer', 'Software Engineer', 'React', 'TypeScript', 'Node.js', 'Portfolio'],
      },
      author: { type: String, default: 'Ahmed Gafar' },
      ogImageUrl: { type: String, default: '' },
      canonicalUrl: { type: String, default: '' },
      themeColor: { type: String, default: '#020617' },
      robots: {
        type: String,
        enum: ['index, follow', 'noindex, nofollow', 'index, nofollow', 'noindex, follow'],
        default: 'index, follow',
      },
      twitterCard: {
        type: String,
        enum: ['summary', 'summary_large_image'],
        default: 'summary_large_image',
      },
      twitterHandle: { type: String, default: '' },
      googleSiteVerification: { type: String, default: '' },
      bingSiteVerification: { type: String, default: '' },
    },
    activeWallpaperId: { type: String, default: 'preset-aurora' },
    wallpapers: { type: [WallpaperSchema], default: [] },
  },
  { timestamps: true }
);

export const SiteConfig = (mongoose.models.SiteConfig as mongoose.Model<ISiteConfig>) || mongoose.model<ISiteConfig>('SiteConfig', SiteConfigSchema);
