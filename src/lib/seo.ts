import type { Metadata } from 'next';
import { env } from '@/config/env';
import type { PortfolioBundle, ProjectItem, SeoConfig } from '@/types';
import type { ServerPortfolioPayload, ServerProjectRecord } from './portfolioServer';
import { isVideoMediaUrl } from '@/utils/mediaValidation';

const FALLBACK_SITE_URL = 'http://localhost:3000';

/**
 * Resolves the authoritative canonical site origin (without trailing slash) for
 * metadataBase, canonical links, Open Graph URLs, sitemap.xml, robots.txt, and llms.txt.
 */
export function resolveSiteUrl(canonicalUrl?: string): string {
  const candidates = [
    canonicalUrl?.trim(),
    process.env.NEXT_PUBLIC_SITE_URL?.trim(),
    process.env.SITE_URL?.trim(),
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : '',
    env.CLIENT_URL && !/localhost|127\.0\.0\.1/i.test(env.CLIENT_URL) ? env.CLIENT_URL.trim() : '',
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : '',
    env.CLIENT_URL?.trim(),
    FALLBACK_SITE_URL,
  ];

  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const normalized = candidate.startsWith('http://') || candidate.startsWith('https://')
        ? candidate
        : `https://${candidate}`;
      const url = new URL(normalized);
      return url.origin.replace(/\/+$/, '');
    } catch {
      continue;
    }
  }

  return FALLBACK_SITE_URL;
}

/**
 * Converts a relative or absolute media/page URL into a clean absolute URL.
 */
export function toAbsoluteUrl(url: string | undefined | null, siteUrl: string): string | undefined {
  const raw = (url || '').trim();
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('//')) return `https:${raw}`;
  if (raw.startsWith('/')) return `${siteUrl}${raw}`;
  return `${siteUrl}/${raw}`;
}

/**
 * Strips rich HTML (TipTap output) into clean, readable plain text for meta descriptions,
 * JSON-LD articleBody, and search engine snippets.
 */
export function stripHtmlToText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote|pre)>/gi, ' ')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Converts TipTap rich HTML into clean, structured Markdown for AI / LLM crawlers (llms-full.txt).
 */
export function htmlToCleanMarkdown(html: string): string {
  if (!html) return '';
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '\n### $1\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n#### $1\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n##### $1\n')
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, '\n###### $1\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, '\n> $1\n')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|ul|ol|pre|table|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function truncateAtWord(text: string, maxLength = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  const cutoff = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cutoff.replace(/[.,;:\-]+$/, '')}…`;
}

export function parseRobotsDirective(directive?: SeoConfig['robots']): Metadata['robots'] {
  const value = directive || 'index, follow';
  const index = !value.includes('noindex');
  const follow = !value.includes('nofollow');

  return {
    index,
    follow,
    googleBot: {
      index,
      follow,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  };
}

export function deduplicateKeywords(items: Array<string | undefined | null>, limit = 30): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const val = (raw || '').trim();
    if (!val) continue;
    const lower = val.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push(val);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Picks the best non-video preview image for a project (thumbnail -> gallery -> site OG -> avatar).
 */
export function resolveProjectOgImage(
  project: ProjectItem,
  siteUrl: string,
  bundle: PortfolioBundle
): string | undefined {
  if (project.thumbnailUrl && !isVideoMediaUrl(project.thumbnailUrl)) {
    return toAbsoluteUrl(project.thumbnailUrl, siteUrl);
  }
  for (const item of project.gallery || []) {
    if (item.url && !isVideoMediaUrl(item.url)) {
      return toAbsoluteUrl(item.url, siteUrl);
    }
  }
  if (bundle.config.seo.ogImageUrl) {
    return toAbsoluteUrl(bundle.config.seo.ogImageUrl, siteUrl);
  }
  if (bundle.about.avatarUrl) {
    return toAbsoluteUrl(bundle.about.avatarUrl, siteUrl);
  }
  return undefined;
}

/**
 * Builds rich, unique SEO metadata for an individual project case study page (`/projects/[slug]`),
 * deriving title, description, keywords, canonical URL, OpenGraph, and Twitter cards automatically
 * from project content while honoring optional custom SEO overrides.
 */
export function buildProjectMetadata(
  project: ServerProjectRecord,
  bundle: ServerPortfolioPayload
): Metadata {
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const authorName = bundle.config.seo.author?.trim() || bundle.about.fullName || 'Portfolio Author';
  const siteName = bundle.config.seo.tabTitle?.trim() || `${authorName} — Portfolio`;
  const canonicalUrl = `${siteUrl}/projects/${project.slug}`;

  const plainBody = stripHtmlToText(project.content);
  const autoTitle = `${project.title} — ${authorName} | Project Case Study`;
  const title = project.seoTitle?.trim() || autoTitle;

  const autoDescriptionSource =
    project.summary.trim().length >= 110
      ? project.summary.trim()
      : `${project.summary.trim()}${plainBody ? ` — ${plainBody}` : ''}`;
  const description = truncateAtWord(
    project.seoDescription?.trim() || autoDescriptionSource,
    160
  );

  const keywords = deduplicateKeywords(
    [
      ...(project.seoKeywords || []),
      project.title,
      `${project.title} project`,
      `${project.title} case study`,
      ...(project.techTags || []),
      authorName,
      bundle.about.jobTitle,
      ...bundle.config.seo.keywords.slice(0, 8),
    ],
    28
  );

  const ogImage = resolveProjectOgImage(project, siteUrl, bundle);
  const galleryImages = (project.gallery || [])
    .filter((g) => g.url && !isVideoMediaUrl(g.url))
    .map((g) => toAbsoluteUrl(g.url, siteUrl))
    .filter((u): u is string => Boolean(u));

  const ogImages = deduplicateKeywords([ogImage, ...galleryImages], 4).map((url) => ({
    url,
    alt: project.title,
  }));

  const twitterHandle = bundle.config.seo.twitterHandle?.trim() || undefined;

  return {
    title,
    description,
    keywords,
    authors: [{ name: authorName, url: siteUrl }],
    creator: authorName,
    publisher: authorName,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: parseRobotsDirective(bundle.config.seo.robots),
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title,
      description,
      siteName,
      locale: 'en_US',
      publishedTime: project.createdAt,
      modifiedTime: project.updatedAt || project.createdAt,
      authors: [authorName],
      tags: project.techTags,
      images: ogImages.length > 0 ? ogImages : undefined,
    },
    twitter: {
      card: bundle.config.seo.twitterCard || 'summary_large_image',
      title,
      description,
      creator: twitterHandle,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

/**
 * Builds rich Schema.org JSON-LD `@graph` for the Homepage (`/`) so Google, Bing,
 * ChatGPT, Gemini, Perplexity, and Claude understand the portfolio owner's identity,
 * skills, work history, education, and every published project URL.
 */
export function buildHomeJsonLd(bundle: ServerPortfolioPayload, siteUrl: string) {
  const { about, config, contact, experiences, projects, skills, education } = bundle;
  const authorName = about.fullName || config.seo.author || 'Full-Stack Software Engineer';
  const siteName = config.seo.tabTitle || config.seo.metaTitle || `${authorName} Portfolio`;
  const description =
    config.seo.metaDescription ||
    `${authorName} — ${about.jobTitle}. ${about.focusOn} ${about.stack}`.trim();

  const sameAs = deduplicateKeywords(
    [
      about.githubUrl,
      about.linkedinUrl,
      ...(contact.socials || []).map((s) => s.url),
    ].filter((u) => Boolean(u && /^https?:\/\//i.test(u))),
    15
  );

  const knowsAbout = deduplicateKeywords(
    [
      ...skills.flatMap((g) => g.skills.map((s) => s.name)),
      ...(about.tools || []),
      ...(about.customTools || []).filter((t) => t.visible !== false).map((t) => t.name),
      ...projects.flatMap((p) => p.techTags || []),
      ...(config.seo.keywords || []),
    ],
    45
  );

  const currentExperience = experiences.find((e) => e.current) || experiences[0];
  const avatarAbs = toAbsoluteUrl(about.avatarUrl || config.seo.ogImageUrl, siteUrl);

  const personNode: Record<string, unknown> = {
    '@type': 'Person',
    '@id': `${siteUrl}/#person`,
    name: authorName,
    jobTitle: about.jobTitle,
    description,
    url: siteUrl,
    ...(avatarAbs ? { image: avatarAbs } : {}),
    ...(contact.email ? { email: `mailto:${contact.email}` } : {}),
    ...(about.location
      ? {
          homeLocation: {
            '@type': 'Place',
            name: about.location,
          },
        }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(knowsAbout.length > 0 ? { knowsAbout } : {}),
    ...(currentExperience
      ? {
          worksFor: {
            '@type': 'Organization',
            name: currentExperience.company,
          },
        }
      : {}),
    ...(education.length > 0
      ? {
          alumniOf: education.map((edu) => ({
            '@type': 'EducationalOrganization',
            name: edu.institution,
          })),
        }
      : {}),
  };

  const websiteNode = {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: siteName,
    description,
    inLanguage: 'en',
    publisher: { '@id': `${siteUrl}/#person` },
    author: { '@id': `${siteUrl}/#person` },
  };

  const profilePageNode = {
    '@type': 'ProfilePage',
    '@id': `${siteUrl}/#profilepage`,
    url: siteUrl,
    name: config.seo.metaTitle || siteName,
    description,
    mainEntity: { '@id': `${siteUrl}/#person` },
    isPartOf: { '@id': `${siteUrl}/#website` },
    ...(bundle.configUpdatedAt ? { dateModified: bundle.configUpdatedAt } : {}),
  };

  const projectsListNode = {
    '@type': 'ItemList',
    '@id': `${siteUrl}/#projects-list`,
    name: `${authorName} — Featured Projects & Case Studies`,
    numberOfItems: projects.length,
    itemListElement: projects.map((project, index) => {
      const img = resolveProjectOgImage(project, siteUrl, bundle);
      return {
        '@type': 'ListItem',
        position: index + 1,
        url: `${siteUrl}/projects/${project.slug}`,
        name: project.title,
        description: project.summary,
        ...(img ? { image: img } : {}),
      };
    }),
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [personNode, websiteNode, profilePageNode, projectsListNode],
  };
}

/**
 * Builds Schema.org JSON-LD for the `/projects` index page.
 */
export function buildProjectsIndexJsonLd(bundle: ServerPortfolioPayload, siteUrl: string) {
  const authorName = bundle.about.fullName || bundle.config.seo.author || 'Portfolio Author';
  const projectsUrl = `${siteUrl}/projects`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: siteUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Projects',
            item: projectsUrl,
          },
        ],
      },
      {
        '@type': 'CollectionPage',
        '@id': `${projectsUrl}#collection`,
        url: projectsUrl,
        name: `Projects & Case Studies — ${authorName}`,
        description: `Explore ${bundle.projects.length} full-stack software engineering projects and technical case studies built by ${authorName}.`,
        isPartOf: { '@id': `${siteUrl}/#website` },
        author: {
          '@type': 'Person',
          '@id': `${siteUrl}/#person`,
          name: authorName,
          url: siteUrl,
        },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: bundle.projects.length,
          itemListElement: bundle.projects.map((project, index) => {
            const img = resolveProjectOgImage(project, siteUrl, bundle);
            return {
              '@type': 'ListItem',
              position: index + 1,
              url: `${siteUrl}/projects/${project.slug}`,
              name: project.title,
              description: project.summary,
              ...(img ? { image: img } : {}),
            };
          }),
        },
      },
    ],
  };
}

/**
 * Builds rich Schema.org JSON-LD for an individual project case study page (`/projects/[slug]`).
 */
export function buildProjectDetailJsonLd(
  project: ServerProjectRecord,
  bundle: ServerPortfolioPayload,
  siteUrl: string
) {
  const authorName = bundle.about.fullName || bundle.config.seo.author || 'Portfolio Author';
  const projectUrl = `${siteUrl}/projects/${project.slug}`;
  const ogImage = resolveProjectOgImage(project, siteUrl, bundle);
  const plainBody = stripHtmlToText(project.content);
  const keywords = deduplicateKeywords(
    [...(project.seoKeywords || []), ...(project.techTags || []), project.title],
    24
  );

  const sameAs = deduplicateKeywords(
    [project.liveUrl, project.repoUrl].filter((u) => Boolean(u && /^https?:\/\//i.test(u))),
    4
  );

  const articleNode: Record<string, unknown> = {
    '@type': ['TechArticle', 'SoftwareSourceCode'],
    '@id': `${projectUrl}#project`,
    url: projectUrl,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': projectUrl,
    },
    name: project.title,
    headline: project.seoTitle?.trim() || project.title,
    description: project.seoDescription?.trim() || project.summary,
    abstract: project.summary,
    ...(plainBody ? { articleBody: plainBody } : {}),
    ...(ogImage ? { image: ogImage } : {}),
    inLanguage: 'en',
    keywords: keywords.join(', '),
    programmingLanguage: project.techTags,
    ...(project.repoUrl && /^https?:\/\//i.test(project.repoUrl)
      ? { codeRepository: project.repoUrl }
      : {}),
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(project.createdAt ? { datePublished: project.createdAt } : {}),
    ...(project.updatedAt || project.createdAt
      ? { dateModified: project.updatedAt || project.createdAt }
      : {}),
    author: {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: authorName,
      jobTitle: bundle.about.jobTitle,
      url: siteUrl,
    },
    creator: {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: authorName,
      url: siteUrl,
    },
    publisher: {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: authorName,
      url: siteUrl,
    },
  };

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: siteUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Projects',
        item: `${siteUrl}/projects`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: project.title,
        item: projectUrl,
      },
    ],
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [breadcrumbNode, articleNode],
  };
}
