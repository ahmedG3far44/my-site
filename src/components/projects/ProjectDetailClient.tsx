'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderGit2,
  Github,
  Home,
  Image as ImageIcon,
  Linkedin,
  Maximize2,
  Share2,
  Terminal,
  X,
} from 'lucide-react';
import type { AboutData, ProjectItem, SiteConfig } from '@/types';
import { isVideoMediaUrl } from '@/utils/mediaValidation';
import { Button, Card } from '@/components/ui';

interface LightboxImage {
  url: string;
  caption?: string;
}

interface ProjectDetailClientProps {
  project: ProjectItem;
  otherProjects: ProjectItem[];
  about: AboutData;
  config: SiteConfig;
  canonicalUrl: string;
  wallpaperUrl: string;
  wallpaperMediaType: 'image' | 'video';
}

export const ProjectDetailClient: React.FC<ProjectDetailClientProps> = ({
  project,
  otherProjects,
  about,
  config,
  canonicalUrl,
  wallpaperUrl,
  wallpaperMediaType,
}) => {
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(0);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImage[];
    index: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const allProjectImages = useMemo<LightboxImage[]>(() => {
    const list: LightboxImage[] = [];
    const seen = new Set<string>();

    const pushUnique = (url: string, caption?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({ url, caption });
    };

    if (project.thumbnailUrl && !isVideoMediaUrl(project.thumbnailUrl)) {
      pushUnique(project.thumbnailUrl, project.title);
    }

    if (project.content) {
      const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
      let match: RegExpExecArray | null;
      while ((match = imgRegex.exec(project.content)) !== null) {
        const src = match[1];
        const altMatch = match[0].match(/alt=["']([^"']*)["']/i);
        pushUnique(src, altMatch?.[1] || project.title);
      }
    }

    for (const item of project.gallery || []) {
      pushUnique(item.url, item.caption || project.title);
    }

    return list;
  }, [project]);

  const openFullscreenImage = (url: string, caption?: string) => {
    const idx = allProjectImages.findIndex((img) => img.url === url);
    if (idx >= 0) {
      setLightboxState({ images: allProjectImages, index: idx });
    } else {
      setLightboxState({ images: [{ url, caption }], index: 0 });
    }
  };

  useEffect(() => {
    if (!lightboxState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxState(null);
      } else if (e.key === 'ArrowRight' && lightboxState.images.length > 1) {
        setLightboxState((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      } else if (e.key === 'ArrowLeft' && lightboxState.images.length > 1) {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                index: (prev.index - 1 + prev.images.length) % prev.images.length,
              }
            : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState]);

  const handleRichContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG') {
      const imgEl = target as HTMLImageElement;
      if (imgEl.src) {
        openFullscreenImage(imgEl.src, imgEl.alt || project.title);
      }
    }
  };

  const handleCopyUrl = async () => {
    try {
      const shareUrl = typeof window !== 'undefined' ? window.location.href : canonicalUrl;
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted browsers
    }
  };

  const isVideoBg = wallpaperMediaType === 'video' && Boolean(wallpaperUrl);

  const lightboxPortal =
    lightboxState &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Fullscreen image viewer"
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
        onClick={() => setLightboxState(null)}
      >
        <div
          className="fixed top-0 right-0 left-0 z-10 flex items-center justify-between px-4 py-3.5 sm:px-6"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="rounded-lg border border-white/15 bg-black/60 px-3 py-1 font-mono text-xs text-slate-200 backdrop-blur-md">
            {lightboxState.index + 1} / {lightboxState.images.length}
            {lightboxState.images[lightboxState.index]?.caption
              ? ` · ${lightboxState.images[lightboxState.index].caption}`
              : ''}
          </span>

          <button
            type="button"
            onClick={() => setLightboxState(null)}
            aria-label="Close fullscreen image"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/70 px-3 py-1.5 font-mono text-xs text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/15"
          >
            <span>Close</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {lightboxState.images.length > 1 && (
          <button
            type="button"
            aria-label="Previous image"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxState((prev) =>
                prev
                  ? {
                      ...prev,
                      index: (prev.index - 1 + prev.images.length) % prev.images.length,
                    }
                  : null
              );
            }}
            className="fixed top-1/2 left-3 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/65 p-2.5 text-white backdrop-blur-md transition hover:bg-white/20 sm:left-6"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}

        <img
          src={lightboxState.images[lightboxState.index]?.url}
          alt={lightboxState.images[lightboxState.index]?.caption || 'Fullscreen preview'}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[86vh] max-w-[94vw] rounded-lg object-contain shadow-2xl select-none"
        />

        {lightboxState.images.length > 1 && (
          <button
            type="button"
            aria-label="Next image"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxState((prev) =>
                prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
              );
            }}
            className="fixed top-1/2 right-3 z-10 -translate-y-1/2 rounded-full border border-white/20 bg-black/65 p-2.5 text-white backdrop-blur-md transition hover:bg-white/20 sm:right-6"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        )}
      </div>,
      document.body
    );

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-slate-950 text-slate-100">
      {lightboxPortal}

      {/* Desktop Wallpaper Backdrop */}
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

      {/* Top Sticky Navigation */}
      <header className="terminal-header-bar sticky top-0 z-30 w-full">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 font-mono text-xs">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-semibold transition hover:text-[var(--terminal-accent)]"
            >
              <Terminal className="h-4 w-4 terminal-accent-text" />
              <span>{config.logoText || about.fullName}</span>
            </Link>
            <span className="opacity-40">/</span>
            <Link
              href="/projects"
              className="opacity-80 transition hover:text-[var(--terminal-accent)] hover:opacity-100"
            >
              projects
            </Link>
            <span className="hidden opacity-40 sm:inline">/</span>
            <span className="hidden truncate terminal-accent-text sm:inline">{project.slug}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link href="/projects">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
                All Projects
              </Button>
            </Link>
            <Link href="/">
              <Button variant="secondary" size="sm" leftIcon={<Home className="h-3.5 w-3.5" />}>
                <span className="hidden sm:inline">Portfolio OS</span>
                <span className="sm:hidden">Home</span>
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Server-Rendered Case Study Content */}
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="terminal-surface overflow-hidden p-5 sm:p-8 lg:p-10">
          {/* Visible Breadcrumb Navigation */}
          <nav
            aria-label="Breadcrumb"
            className="mb-5 flex flex-wrap items-center gap-1.5 font-mono text-xs opacity-75"
          >
            <Link href="/" className="transition hover:text-[var(--terminal-accent)]">
              Home
            </Link>
            <span>/</span>
            <Link href="/projects" className="transition hover:text-[var(--terminal-accent)]">
              Projects
            </Link>
            <span>/</span>
            <span aria-current="page" className="terminal-accent-text">
              {project.title}
            </span>
          </nav>

          {/* Hero Header */}
          <div className="space-y-4 border-b border-white/10 pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                {project.year && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 opacity-85">
                    <Calendar className="h-3.5 w-3.5 terminal-accent-text" />
                    {project.year}
                  </span>
                )}
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 opacity-75">
                  By {about.fullName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyUrl}
                  leftIcon={
                    copied ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {copied ? 'Link Copied' : 'Share'}
                </Button>
                {project.repoUrl && (
                  <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="secondary" size="sm" leftIcon={<Github className="h-3.5 w-3.5" />}>
                      Source Code
                    </Button>
                  </a>
                )}
                {project.liveUrl && (
                  <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
                    <Button
                      variant="accent"
                      size="sm"
                      leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      Live Demo
                    </Button>
                  </a>
                )}
              </div>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              {project.title}
            </h1>

            <p className="max-w-3xl text-sm leading-relaxed opacity-85 sm:text-base">
              {project.summary}
            </p>

            {project.techTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {project.techTags.map((tag, i) => (
                  <span
                    key={`${tag}-${i}`}
                    className="terminal-accent-soft rounded-md border px-2.5 py-1 font-mono text-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Hero Media */}
          <div className="mt-7">
            {project.videoUrl ? (
              <div className="overflow-hidden rounded-xl border border-white/15 bg-black shadow-xl">
                <video
                  src={project.videoUrl}
                  poster={
                    project.thumbnailUrl && !isVideoMediaUrl(project.thumbnailUrl)
                      ? project.thumbnailUrl
                      : undefined
                  }
                  controls
                  className="block h-auto w-full"
                />
              </div>
            ) : project.thumbnailUrl && isVideoMediaUrl(project.thumbnailUrl) ? (
              <div className="overflow-hidden rounded-xl border border-white/15 bg-black shadow-xl">
                <video
                  src={project.thumbnailUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  controls
                  className="block h-auto w-full"
                />
              </div>
            ) : (
              project.thumbnailUrl && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openFullscreenImage(project.thumbnailUrl, project.title)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openFullscreenImage(project.thumbnailUrl, project.title);
                    }
                  }}
                  title="Click to view fullscreen"
                  className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-white/15 bg-slate-950/60 shadow-xl"
                >
                  <img
                    src={project.thumbnailUrl}
                    alt={`${project.title} — project showcase preview`}
                    className="block h-auto w-full object-contain transition duration-300 group-hover:brightness-105"
                  />
                  <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                    <Maximize2 className="h-3.5 w-3.5 terminal-accent-text" />
                    View Fullscreen
                  </span>
                </div>
              )
            )}
          </div>

          {/* Full Rich HTML Case Study Body */}
          <section
            aria-label="Project case study details"
            onClick={handleRichContentClick}
            className="rich-content mt-7 rounded-xl border border-white/10 bg-black/25 p-5 text-sm leading-relaxed sm:p-7 sm:text-[15px]"
            dangerouslySetInnerHTML={{ __html: project.content }}
          />

          {/* Media Gallery */}
          {project.gallery && project.gallery.length > 0 && (
            <section aria-label="Project media gallery" className="mt-8 space-y-3">
              <h2 className="flex items-center gap-2 font-mono text-xs font-semibold terminal-accent-text">
                <ImageIcon className="h-4 w-4" />
                Media Gallery ({project.gallery.length}) — click any image for fullscreen
              </h2>

              <div
                role="button"
                tabIndex={0}
                onClick={() => {
                  const current = project.gallery[activeGalleryIdx];
                  if (current) openFullscreenImage(current.url, current.caption);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const current = project.gallery[activeGalleryIdx];
                    if (current) openFullscreenImage(current.url, current.caption);
                  }
                }}
                className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-white/10 bg-black/40"
              >
                <img
                  src={project.gallery[activeGalleryIdx]?.url}
                  alt={
                    project.gallery[activeGalleryIdx]?.caption ||
                    `${project.title} gallery screenshot ${activeGalleryIdx + 1}`
                  }
                  className="block h-auto max-h-[540px] w-full object-contain"
                />
                <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3.5 w-3.5 terminal-accent-text" />
                  Fullscreen
                </span>
                {project.gallery[activeGalleryIdx]?.caption && (
                  <p className="border-t border-white/10 px-4 py-2.5 font-mono text-xs opacity-75">
                    {project.gallery[activeGalleryIdx].caption}
                  </p>
                )}
              </div>

              {project.gallery.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {project.gallery.map((img, idx) => (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      onClick={() => setActiveGalleryIdx(idx)}
                      className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border transition ${
                        idx === activeGalleryIdx
                          ? 'border-[var(--terminal-accent)] ring-2 ring-[var(--terminal-accent)]/40'
                          : 'border-white/10 opacity-65 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img.url}
                        alt={img.caption || `${project.title} thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Author & Portfolio CTA Card */}
          <aside className="mt-10 flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-5 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="font-mono text-[11px] uppercase tracking-wider terminal-accent-text">
                Built &amp; Engineered By
              </p>
              <h2 className="text-base font-bold sm:text-lg">{about.fullName}</h2>
              <p className="text-xs opacity-80 sm:text-sm">
                {about.jobTitle} · {about.location}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {about.githubUrl && (
                <a href={about.githubUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" leftIcon={<Github className="h-3.5 w-3.5" />}>
                    GitHub
                  </Button>
                </a>
              )}
              {about.linkedinUrl && (
                <a href={about.linkedinUrl} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" leftIcon={<Linkedin className="h-3.5 w-3.5" />}>
                    LinkedIn
                  </Button>
                </a>
              )}
              <Link href="/">
                <Button variant="accent" size="sm" leftIcon={<Terminal className="h-3.5 w-3.5" />}>
                  Open Interactive Portfolio
                </Button>
              </Link>
            </div>
          </aside>

          {/* Related Projects (Internal SEO Linking) */}
          {otherProjects.length > 0 && (
            <section aria-label="More projects" className="mt-10 space-y-4 border-t border-white/15 pt-7">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold">More Projects &amp; Case Studies</h2>
                <Link href="/projects">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                    View All ({otherProjects.length + 1})
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {otherProjects.slice(0, 6).map((proj) => {
                  const isVid = Boolean(proj.thumbnailUrl && isVideoMediaUrl(proj.thumbnailUrl));
                  return (
                    <Link
                      key={proj._id}
                      href={`/projects/${proj.slug}`}
                      className="block h-full"
                    >
                      <Card
                        variant="terminal"
                        padding="none"
                        className="project-showcase-card group flex h-full flex-col overflow-hidden rounded-2xl"
                      >
                        <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-slate-950/90">
                          {proj.thumbnailUrl ? (
                            isVid ? (
                              <video
                                src={proj.thumbnailUrl}
                                muted
                                loop
                                playsInline
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <img
                                src={proj.thumbnailUrl}
                                alt={proj.title}
                                loading="lazy"
                                className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            )
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-slate-900">
                              <FolderGit2 className="h-9 w-9 opacity-30" />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div className="space-y-1.5">
                            <h3 className="text-sm font-bold leading-snug transition-colors group-hover:text-[var(--terminal-accent)]">
                              {proj.title}
                            </h3>
                            <p className="line-clamp-2 text-xs opacity-75">{proj.summary}</p>
                          </div>
                          <span className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] font-semibold terminal-accent-text">
                            Read case study
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </article>
      </main>
    </div>
  );
};
