import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink, FolderGit2, Github, Home, Terminal } from 'lucide-react';
import { getServerPortfolioBundle } from '@/lib/portfolioServer';
import {
  buildProjectsIndexJsonLd,
  deduplicateKeywords,
  parseRobotsDirective,
  resolveSiteUrl,
  toAbsoluteUrl,
} from '@/lib/seo';
import { isVideoMediaUrl } from '@/utils/mediaValidation';
import { Button, Card } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const authorName = bundle.config.seo.author?.trim() || bundle.about.fullName || 'Portfolio Author';
  const title = `Projects & Case Studies — ${authorName}`;
  const topTechs = deduplicateKeywords(
    bundle.projects.flatMap((p) => p.techTags || []),
    8
  );
  const description = `Explore ${bundle.projects.length} software engineering projects and technical case studies by ${authorName}${
    topTechs.length > 0 ? ` featuring ${topTechs.join(', ')}` : ''
  }.`;

  const keywords = deduplicateKeywords(
    [
      `${authorName} projects`,
      'Software Engineering Projects',
      'Full-Stack Case Studies',
      ...bundle.projects.map((p) => p.title),
      ...bundle.projects.flatMap((p) => p.techTags || []),
      ...bundle.config.seo.keywords,
    ],
    30
  );

  const ogImage = toAbsoluteUrl(
    bundle.config.seo.ogImageUrl || bundle.about.avatarUrl,
    siteUrl
  );

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `${siteUrl}/projects`,
    },
    robots: parseRobotsDirective(bundle.config.seo.robots),
    openGraph: {
      type: 'website',
      url: `${siteUrl}/projects`,
      title,
      description,
      siteName: bundle.config.seo.tabTitle || authorName,
      images: ogImage ? [{ url: ogImage, alt: title }] : undefined,
    },
    twitter: {
      card: bundle.config.seo.twitterCard || 'summary_large_image',
      title,
      description,
      creator: bundle.config.seo.twitterHandle?.trim() || undefined,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function ProjectsIndexPage() {
  const bundle = await getServerPortfolioBundle();
  const siteUrl = resolveSiteUrl(bundle.config.seo.canonicalUrl);
  const jsonLd = buildProjectsIndexJsonLd(bundle, siteUrl);

  const { projects, about, config } = bundle;
  const activeWallpaper =
    config.wallpapers.find((w) => w.id === config.activeWallpaperId) || config.wallpapers[0];
  const wallpaperUrl = activeWallpaper?.url || '';
  const isVideoBg =
    Boolean(wallpaperUrl) &&
    (activeWallpaper?.mediaType === 'video' ||
      /\.(mp4|webm)(\?.*)?$/i.test(wallpaperUrl) ||
      wallpaperUrl.includes('/video/upload/'));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="relative min-h-screen w-full overflow-x-clip bg-slate-950 text-slate-100">
        {!isVideoBg && wallpaperUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${wallpaperUrl})` }}
          />
        )}
        {isVideoBg && (
          <video
            src={wallpaperUrl}
            autoPlay
            loop
            muted
            playsInline
            className="pointer-events-none fixed inset-0 h-full w-full object-cover"
          />
        )}
        <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950/70 via-slate-950/55 to-slate-950/85" />

        <header className="terminal-header-bar sticky top-0 z-30 w-full">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-semibold transition hover:text-[var(--terminal-accent)]"
              >
                <Terminal className="h-4 w-4 terminal-accent-text" />
                <span>{config.logoText || about.fullName}</span>
              </Link>
              <span className="opacity-40">/</span>
              <span className="terminal-accent-text">projects</span>
            </div>

            <Link href="/">
              <Button variant="secondary" size="sm" leftIcon={<Home className="h-3.5 w-3.5" />}>
                Back to Portfolio OS
              </Button>
            </Link>
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="terminal-surface p-5 sm:p-8 lg:p-10">
            <nav
              aria-label="Breadcrumb"
              className="mb-4 flex items-center gap-1.5 font-mono text-xs opacity-75"
            >
              <Link href="/" className="transition hover:text-[var(--terminal-accent)]">
                Home
              </Link>
              <span>/</span>
              <span aria-current="page" className="terminal-accent-text">
                Projects
              </span>
            </nav>

            <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
              <div className="space-y-2">
                <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                  Projects &amp; Technical Case Studies
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed opacity-80 sm:text-base">
                  Production software systems, web applications, and architecture case studies built
                  by {about.fullName} ({about.jobTitle}).
                </p>
              </div>
              <span className="self-start rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 font-mono text-xs sm:self-auto">
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </span>
            </div>

            {projects.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-10 text-center font-mono text-sm opacity-75">
                No projects published yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {projects.map((project) => {
                  const isVideoThumb = Boolean(
                    project.thumbnailUrl && isVideoMediaUrl(project.thumbnailUrl)
                  );
                  return (
                    <article key={project._id} className="h-full">
                      <Card
                        variant="terminal"
                        padding="none"
                        className="project-showcase-card group flex h-full flex-col overflow-hidden rounded-2xl"
                      >
                        <Link
                          href={`/projects/${project.slug}`}
                          className="relative block aspect-video w-full overflow-hidden border-b border-white/10 bg-slate-950/90"
                        >
                          {project.thumbnailUrl ? (
                            isVideoThumb ? (
                              <video
                                src={project.thumbnailUrl}
                                autoPlay
                                muted
                                loop
                                playsInline
                                className="relative z-10 h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                              />
                            ) : (
                              <>
                                <img
                                  src={project.thumbnailUrl}
                                  alt=""
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl select-none"
                                />
                                <img
                                  src={project.thumbnailUrl}
                                  alt={project.title}
                                  loading="lazy"
                                  className="relative z-10 h-full w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                                />
                              </>
                            )
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
                              <FolderGit2 className="h-11 w-11 opacity-30" />
                            </div>
                          )}
                        </Link>

                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="text-base font-bold leading-snug tracking-tight transition-colors group-hover:text-[var(--terminal-accent)] sm:text-lg">
                                <Link href={`/projects/${project.slug}`}>{project.title}</Link>
                              </h2>
                              {project.year && (
                                <span className="shrink-0 font-mono text-[11px] opacity-60">
                                  {project.year}
                                </span>
                              )}
                            </div>

                            <p className="line-clamp-3 text-xs leading-relaxed opacity-80 sm:text-[13px]">
                              {project.summary}
                            </p>

                            <div className="flex flex-wrap gap-1.5 pt-1.5">
                              {project.techTags.slice(0, 5).map((tag, i) => (
                                <span
                                  key={`${tag}-${i}`}
                                  className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] opacity-85"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs">
                            <Link
                              href={`/projects/${project.slug}`}
                              className="inline-flex items-center gap-1 font-semibold terminal-accent-text hover:underline"
                            >
                              <span>View case study</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>

                            <div className="flex items-center gap-1.5">
                              {project.repoUrl && (
                                <a
                                  href={project.repoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${project.title} repository`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] opacity-80 transition hover:border-white/25 hover:bg-white/10 hover:opacity-100"
                                >
                                  <Github className="h-3.5 w-3.5" />
                                </a>
                              )}
                              {project.liveUrl && (
                                <a
                                  href={project.liveUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${project.title} live website`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] opacity-80 transition hover:border-[var(--terminal-accent)]/50 hover:bg-white/10 hover:text-[var(--terminal-accent)] hover:opacity-100"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
    </>
  );
}
