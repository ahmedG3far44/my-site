import { SeoConfig } from '../types';

const CMS_SEO_ATTR = 'data-cms-seo';

/**
 * Only touches `<meta>` nodes created by this helper (`data-cms-seo="true"`).
 * Never mutates or removes Next.js / React-managed `<head>` metadata nodes,
 * which would otherwise detach fiber nodes and throw `removeChild` on navigation.
 */
function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"][${CMS_SEO_ATTR}="true"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);

  if (!content.trim()) {
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    return;
  }

  if (existing) {
    existing.setAttribute('content', content);
  } else {
    const meta = document.createElement('meta');
    meta.setAttribute(attr, key);
    meta.setAttribute('content', content);
    meta.setAttribute(CMS_SEO_ATTR, 'true');
    document.head.appendChild(meta);
  }
}

/**
 * Only touches `<link>` nodes created by this helper (`data-cms-seo="true"`).
 * Never removes Next.js / React-managed `<link>` tags in `<head>`.
 */
function upsertLinkTag(rel: string, href: string, extraAttrs?: Record<string, string>): void {
  const selector = `link[rel="${rel}"][${CMS_SEO_ATTR}="true"]`;
  const existing = document.head.querySelector<HTMLLinkElement>(selector);

  if (!href.trim()) {
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    return;
  }

  const link = existing || document.createElement('link');
  link.setAttribute('rel', rel);
  link.setAttribute('href', href);
  link.setAttribute(CMS_SEO_ATTR, 'true');

  if (extraAttrs) {
    for (const [k, v] of Object.entries(extraAttrs)) {
      if (v) link.setAttribute(k, v);
      else link.removeAttribute(k);
    }
  }

  if (!existing) {
    document.head.appendChild(link);
  }
}

function inferFaviconMimeType(url: string): string {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.ico')) return 'image/x-icon';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  return 'image/png';
}

/**
 * Applies CMS SEO configuration directly to document.title, browser tab favicons,
 * standard meta tags, Open Graph tags, Twitter Card tags, and canonical link.
 */
export function applySeoMetadata(seo: SeoConfig): void {
  if (typeof document === 'undefined') return;

  const tabTitle = seo.tabTitle?.trim() || 'Terminal Portfolio OS';
  const metaTitle = seo.metaTitle?.trim() || tabTitle;
  const description = seo.metaDescription?.trim() || '';
  const keywordsStr = (seo.keywords || [])
    .map((k) => k.trim())
    .filter(Boolean)
    .join(', ');
  const canonical = seo.canonicalUrl?.trim() || '';
  const ogImage = seo.ogImageUrl?.trim() || '';
  const favicon = seo.faviconUrl?.trim() || '';
  const twitterHandle = seo.twitterHandle?.trim() || '';

  // 1. Browser Tab Title
  document.title = tabTitle;

  // 2. Browser Tab Icon (Favicon + Apple Touch Icon)
  if (favicon) {
    const mimeType = inferFaviconMimeType(favicon);
    upsertLinkTag('icon', favicon, { type: mimeType });
    upsertLinkTag('shortcut icon', favicon, { type: mimeType });
    upsertLinkTag('apple-touch-icon', favicon);
  } else {
    upsertLinkTag('icon', '');
    upsertLinkTag('shortcut icon', '');
    upsertLinkTag('apple-touch-icon', '');
  }

  // 3. Standard SEO Meta Tags
  upsertMetaTag('name', 'title', metaTitle);
  upsertMetaTag('name', 'description', description);
  upsertMetaTag('name', 'keywords', keywordsStr);
  upsertMetaTag('name', 'author', seo.author?.trim() || '');
  upsertMetaTag('name', 'robots', seo.robots || 'index, follow');
  upsertMetaTag('name', 'theme-color', seo.themeColor || '#020617');

  // 4. Canonical URL
  upsertLinkTag('canonical', canonical);

  // 5. Open Graph (Facebook, LinkedIn, Discord, Slack)
  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:title', metaTitle);
  upsertMetaTag('property', 'og:description', description);
  upsertMetaTag('property', 'og:image', ogImage);
  upsertMetaTag('property', 'og:url', canonical);

  // 6. Twitter / X Card
  upsertMetaTag('name', 'twitter:card', seo.twitterCard || 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', metaTitle);
  upsertMetaTag('name', 'twitter:description', description);
  upsertMetaTag('name', 'twitter:image', ogImage);
  upsertMetaTag('name', 'twitter:creator', twitterHandle);
}
