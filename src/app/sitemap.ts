import type { MetadataRoute } from 'next';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import { resolveProjectOgImage, resolveSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);

  const siteLastMod = bundle.configUpdatedAt ? new Date(bundle.configUpdatedAt) : new Date();
  const latestProjectDate = bundle.projects.reduce<Date>((latest, project) => {
    const candidate = new Date(project.updatedAt || project.createdAt || siteLastMod);
    return !Number.isNaN(candidate.getTime()) && candidate > latest ? candidate : latest;
  }, siteLastMod);

  const entries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: latestProjectDate,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${siteUrl}/projects`,
      lastModified: latestProjectDate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ];

  for (const project of bundle.projects) {
    if (!project.slug) continue;
    const lastModRaw = project.updatedAt || project.createdAt;
    const lastModified = lastModRaw ? new Date(lastModRaw) : siteLastMod;
    const ogImage = resolveProjectOgImage(project, siteUrl, bundle);

    entries.push({
      url: `${siteUrl}/projects/${project.slug}`,
      lastModified: Number.isNaN(lastModified.getTime()) ? siteLastMod : lastModified,
      changeFrequency: 'monthly',
      priority: project.featured ? 0.9 : 0.85,
      ...(ogImage ? { images: [ogImage] } : {}),
    });
  }

  return entries;
}
