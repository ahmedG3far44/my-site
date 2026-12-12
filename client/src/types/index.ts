export type SectionId =
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'testimonials'
  | 'contact';

export interface WallpaperItem {
  id: string;
  name: string;
  url: string;
  isPreset: boolean;
  publicId?: string;
  mediaType?: 'image' | 'video';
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
