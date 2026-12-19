import { cache } from 'react';
import mongoose from 'mongoose';
import { ensureDatabaseReady } from '@/config/db';
import { SiteConfig } from '@/models/SiteConfig';
import { About } from '@/models/About';
import { Experience } from '@/models/Experience';
import { Project } from '@/models/Project';
import { SkillGroup } from '@/models/SkillGroup';
import { Education } from '@/models/Education';
import { Testimonial } from '@/models/Testimonial';
import { ContactInfo } from '@/models/Contact';
import {
  DEFAULT_DOCK_CONFIG,
  DEFAULT_PORTFOLIO_DATA,
  DEFAULT_SEO_CONFIG,
  DEFAULT_TOPBAR_CONFIG,
} from '@/data/defaultSeed';
import type {
  AboutData,
  ContactInfoData,
  EducationItem,
  ExperienceItem,
  PortfolioBundle,
  ProjectItem,
  SiteConfig as SiteConfigType,
  SkillGroupItem,
  TestimonialItem,
  WallpaperItem,
} from '@/types';

export interface ServerProjectRecord extends ProjectItem {
  createdAt?: string;
  updatedAt?: string;
}

export interface ServerPortfolioPayload extends PortfolioBundle {
  projects: ServerProjectRecord[];
  configUpdatedAt?: string;
}

function toPlainJson<T>(value: unknown): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function ensureUniqueWallpapers(wallpapers: WallpaperItem[]): WallpaperItem[] {
  const seen = new Set<string>();
  return wallpapers.map((wp, idx) => {
    let id = wp.id || `wp-${idx}`;
    if (seen.has(id)) {
      id = `${id}-${idx}`;
    }
    seen.add(id);
    return id === wp.id ? wp : { ...wp, id };
  });
}

function normalizeServerConfig(raw?: Partial<SiteConfigType> | null): SiteConfigType {
  const rawWallpapers =
    raw?.wallpapers && raw.wallpapers.length > 0
      ? ensureUniqueWallpapers(raw.wallpapers)
      : DEFAULT_PORTFOLIO_DATA.config.wallpapers;

  const activeId =
    raw?.activeWallpaperId && rawWallpapers.some((w) => w.id === raw.activeWallpaperId)
      ? raw.activeWallpaperId
      : rawWallpapers[0]?.id || 'preset-aurora';

  return {
    ...DEFAULT_PORTFOLIO_DATA.config,
    ...(raw || {}),
    visibleSections: {
      ...DEFAULT_PORTFOLIO_DATA.config.visibleSections,
      ...(raw?.visibleSections || {}),
    },
    theme: {
      ...DEFAULT_PORTFOLIO_DATA.config.theme,
      ...(raw?.theme || {}),
    },
    dock: {
      ...DEFAULT_DOCK_CONFIG,
      ...(raw?.dock || {}),
    },
    topBar: {
      ...DEFAULT_TOPBAR_CONFIG,
      ...(raw?.topBar || {}),
    },
    seo: {
      ...DEFAULT_SEO_CONFIG,
      ...(raw?.seo || {}),
      keywords: Array.isArray(raw?.seo?.keywords)
        ? raw.seo.keywords
        : DEFAULT_SEO_CONFIG.keywords,
    },
    activeWallpaperId: activeId,
    wallpapers: rawWallpapers,
  };
}

function buildFallbackPortfolio(): ServerPortfolioPayload {
  return {
    ...toPlainJson<PortfolioBundle>(DEFAULT_PORTFOLIO_DATA),
    config: normalizeServerConfig(DEFAULT_PORTFOLIO_DATA.config),
    projects: toPlainJson<ServerProjectRecord[]>(DEFAULT_PORTFOLIO_DATA.projects),
  };
}

/**
 * Fetches the full public portfolio bundle directly from MongoDB on the server.
 * Memoized per request with React `cache()` so generateMetadata(), generateViewport(),
 * and Page Server Components share a single DB round-trip.
 */
export const getServerPortfolioBundle = cache(async (): Promise<ServerPortfolioPayload> => {
  if (process.env.SKIP_DB_CONNECT === 'true') {
    return buildFallbackPortfolio();
  }

  try {
    await ensureDatabaseReady();

    if (mongoose.connection.readyState !== 1) {
      return buildFallbackPortfolio();
    }

    const [configDoc, aboutDoc, experiences, projects, skills, education, testimonials, contact] =
      await Promise.all([
        SiteConfig.findOne().lean(),
        About.findOne().lean(),
        Experience.find().sort({ order: 1, createdAt: -1 }).lean(),
        Project.find().sort({ order: 1, createdAt: -1 }).lean(),
        SkillGroup.find().sort({ order: 1, createdAt: 1 }).lean(),
        Education.find().sort({ order: 1, createdAt: -1 }).lean(),
        Testimonial.find().sort({ order: 1, createdAt: -1 }).lean(),
        ContactInfo.findOne().lean(),
      ]);

    const plainConfig = configDoc
      ? toPlainJson<Partial<SiteConfigType> & { updatedAt?: string }>(configDoc)
      : null;
    const normalizedConfig = normalizeServerConfig(plainConfig);

    const plainAbout = aboutDoc ? toPlainJson<Partial<AboutData>>(aboutDoc) : null;
    const normalizedAbout: AboutData = {
      ...DEFAULT_PORTFOLIO_DATA.about,
      ...(plainAbout || {}),
      tools: Array.isArray(plainAbout?.tools)
        ? plainAbout.tools
        : DEFAULT_PORTFOLIO_DATA.about.tools,
      customTools: Array.isArray(plainAbout?.customTools) ? plainAbout.customTools : [],
    };

    return {
      config: normalizedConfig,
      about: normalizedAbout,
      experiences: toPlainJson<ExperienceItem[]>(experiences),
      projects: toPlainJson<ServerProjectRecord[]>(projects),
      skills: toPlainJson<SkillGroupItem[]>(skills),
      education: toPlainJson<EducationItem[]>(education),
      testimonials: toPlainJson<TestimonialItem[]>(testimonials),
      contact: contact
        ? toPlainJson<ContactInfoData>(contact)
        : toPlainJson<ContactInfoData>(DEFAULT_PORTFOLIO_DATA.contact),
      configUpdatedAt:
        plainConfig && typeof plainConfig.updatedAt === 'string'
          ? plainConfig.updatedAt
          : undefined,
    };
  } catch (err) {
    console.error('[seo] Falling back to default portfolio data on server:', err);
    return buildFallbackPortfolio();
  }
});

/**
 * Fetches a single project by slug along with sibling projects & global portfolio metadata.
 */
export const getServerProjectBySlug = cache(async (rawSlug: string) => {
  const slug = decodeURIComponent(rawSlug || '').trim().toLowerCase();
  const bundle = await getServerPortfolioBundle();

  const project =
    bundle.projects.find((p) => p.slug.toLowerCase() === slug) || null;

  return {
    project,
    bundle,
  };
});
