import Link from 'next/link';
import { PortfolioPage } from '@/views/PortfolioPage';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import { buildHomeJsonLd, resolveSiteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const jsonLd = buildHomeJsonLd(bundle, siteUrl);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Semantic accessible links so screen readers, Googlebot & AI crawlers discover every standalone project page from "/" */}
      <nav aria-label="Portfolio Projects Directory" className="sr-only">
        <h1>
          {bundle.about.fullName} — {bundle.about.jobTitle}
        </h1>
        <p>{bundle.config.seo.metaDescription || bundle.about.focusOn}</p>
        <Link href="/projects">All Projects &amp; Case Studies ({bundle.projects.length})</Link>
        <ul>
          {bundle.projects.map((project) => (
            <li key={project._id}>
              <Link href={`/projects/${project.slug}`}>
                {project.title} — {project.summary}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <PortfolioPage />
    </>
  );
}
