import type { MetadataRoute } from 'next';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import { resolveSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const PRIVATE_PATHS = ['/admin', '/admin/', '/api/', '/testimonial/'];

export default async function robots(): Promise<MetadataRoute.Robots> {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const isNoIndex = (bundle.config.seo.robots || 'index, follow').includes('noindex');

  if (isNoIndex) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
      sitemap: `${siteUrl}/sitemap.xml`,
      host: siteUrl,
    };
  }

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: PRIVATE_PATHS,
      },
      // Explicitly welcome Google, Bing, and major AI/LLM search crawlers
      {
        userAgent: [
          'Googlebot',
          'Google-Extended',
          'Bingbot',
          'OAI-SearchBot',
          'ChatGPT-User',
          'GPTBot',
          'PerplexityBot',
          'ClaudeBot',
          'Claude-Web',
          'anthropic-ai',
          'Applebot',
          'Applebot-Extended',
          'DuckAssistBot',
        ],
        allow: ['/', '/projects', '/projects/', '/llms.txt', '/llms-full.txt'],
        disallow: PRIVATE_PATHS,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
