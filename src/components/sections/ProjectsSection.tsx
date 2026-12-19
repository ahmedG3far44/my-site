'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Image as ImageIcon,
  FolderGit2,
  Maximize2,
  X,
} from 'lucide-react';
import { ProjectItem } from '../../types';
import { isVideoMediaUrl } from '../../utils/mediaValidation';
import { Button, Card } from '../ui';

interface ProjectsSectionProps {
  projects: ProjectItem[];
}

interface LightboxImage {
  url: string;
  caption?: string;
}

interface ProjectCardProps {
  project: ProjectItem;
  onSelect: (project: ProjectItem) => void;
  compact?: boolean;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onSelect, compact = false }) => {
  const isVideoThumb = Boolean(project.thumbnailUrl && isVideoMediaUrl(project.thumbnailUrl));

  return (
    <Card
      variant="terminal"
      padding="none"
      onClick={() => onSelect(project)}
      className="project-showcase-card group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl"
    >
      {/* Thumbnail-First Showcase Stage (16:9 aspect ratio — fills frame cleanly with zero crop & zero stretch) */}
      <div className="relative aspect-video w-full overflow-hidden border-b border-white/10 bg-slate-950/90">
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
              {/* Subtle ambient backdrop fills edge-to-edge if image ratio differs from 16:9 */}
              <img
                src={project.thumbnailUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-40 blur-xl select-none"
              />
              {/* Foreground thumbnail preserved at exact natural aspect ratio (uncropped & unstretched) */}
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
      </div>

      {/* Card Body */}
      <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-4' : 'p-5'}`}>
        <div className="space-y-2">
          <h3
            className={`font-bold tracking-tight leading-snug transition-colors group-hover:text-[var(--terminal-accent)] ${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            <Link
              href={`/projects/${project.slug}`}
              onClick={(e) => e.stopPropagation()}
              className="hover:underline"
            >
              {project.title}
            </Link>
          </h3>
          <p className="line-clamp-2 text-xs leading-relaxed opacity-75 sm:text-[13px]">
            {project.summary}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1.5">
            {project.techTags.slice(0, compact ? 3 : 5).map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] opacity-85"
              >
                {tag}
              </span>
            ))}
            {project.techTags.length > (compact ? 3 : 5) && (
              <span className="rounded-md border border-white/10 bg-black/25 px-1.5 py-0.5 font-mono text-[10px] opacity-60">
                +{project.techTags.length - (compact ? 3 : 5)}
              </span>
            )}
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-xs">
          <Link
            href={`/projects/${project.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 font-semibold terminal-accent-text hover:underline"
          >
            <span>View case study</span>
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>

          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} repository`}
                title="Source Code"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] opacity-80 transition hover:border-white/25 hover:bg-white/10 hover:opacity-100"
              >
                <Github className="h-3.5 w-3.5" />
                {!compact && <span className="hidden sm:inline">Code</span>}
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${project.title} live site`}
                title="Live Website"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] opacity-80 transition hover:border-[var(--terminal-accent)]/50 hover:bg-white/10 hover:text-[var(--terminal-accent)] hover:opacity-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {!compact && <span className="hidden sm:inline">Live</span>}
              </a>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};

export const ProjectsSection: React.FC<ProjectsSectionProps> = ({ projects }) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState<number>(0);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImage[];
    index: number;
  } | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const selectedProject =
    selectedProjectId ? projects.find((p) => p._id === selectedProjectId) || null : null;

  // Collect all project images (thumbnail + gallery + inline rich HTML <img>) for seamless fullscreen navigation
  const allProjectImages = useMemo<LightboxImage[]>(() => {
    if (!selectedProject) return [];
    const list: LightboxImage[] = [];
    const seen = new Set<string>();

    const pushUnique = (url: string, caption?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({ url, caption });
    };

    if (selectedProject.thumbnailUrl && !isVideoMediaUrl(selectedProject.thumbnailUrl)) {
      pushUnique(selectedProject.thumbnailUrl, selectedProject.title);
    }

    // Extract inline <img> tags from rich HTML content
    if (selectedProject.content) {
      const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/gi;
      let match: RegExpExecArray | null;
      while ((match = imgRegex.exec(selectedProject.content)) !== null) {
        const src = match[1];
        const altMatch = match[0].match(/alt=["']([^"']*)["']/i);
        pushUnique(src, altMatch?.[1] || selectedProject.title);
      }
    }

    for (const item of selectedProject.gallery || []) {
      pushUnique(item.url, item.caption || selectedProject.title);
    }

    return list;
  }, [selectedProject]);

  const openFullscreenImage = (url: string, caption?: string) => {
    const idx = allProjectImages.findIndex((img) => img.url === url);
    if (idx >= 0) {
      setLightboxState({ images: allProjectImages, index: idx });
    } else {
      setLightboxState({ images: [{ url, caption }], index: 0 });
    }
  };

  const scrollTerminalTop = () => {
    const scrollHost = rootRef.current?.closest('.terminal-scroll');
    if (scrollHost) {
      scrollHost.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard navigation: Lightbox (Escape, Left, Right) takes priority over Back to Projects (Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxState) {
        if (e.key === 'Escape') {
          setLightboxState(null);
        } else if (e.key === 'ArrowRight' && lightboxState.images.length > 1) {
          setLightboxState((prev) =>
            prev
              ? { ...prev, index: (prev.index + 1) % prev.images.length }
              : null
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
        return;
      }

      if (selectedProject && e.key === 'Escape') {
        setSelectedProjectId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState, selectedProject]);

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-white/15 p-8 text-center font-mono text-sm opacity-70">
        ./projects directory is empty — publish a project in the Admin CMS.
      </div>
    );
  }

  const openCaseStudy = (project: ProjectItem) => {
    setSelectedProjectId(project._id);
    setActiveGalleryIdx(0);
    setLightboxState(null);
    window.requestAnimationFrame(scrollTerminalTop);
  };

  const handleBackToList = () => {
    setSelectedProjectId(null);
    setLightboxState(null);
    window.requestAnimationFrame(scrollTerminalTop);
  };

  // Delegated click handler so any inline <img> inside rich HTML content opens fullscreen
  const handleRichContentClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG') {
      const imgEl = target as HTMLImageElement;
      if (imgEl.src) {
        openFullscreenImage(imgEl.src, imgEl.alt || selectedProject?.title);
      }
    }
  };

  // Fullscreen Lightbox rendered via Portal to document.body (true 100vw x 100vh fullscreen)
  const lightboxPortal =
    lightboxState &&
    createPortal(
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Fullscreen image viewer"
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-xl sm:p-8"
        onClick={() => setLightboxState(null)}
      >
        {/* Top Controls Bar */}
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

        {/* Previous Arrow */}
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

        {/* Fullscreen Image */}
        <img
          src={lightboxState.images[lightboxState.index]?.url}
          alt={lightboxState.images[lightboxState.index]?.caption || 'Fullscreen preview'}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[86vh] max-w-[94vw] rounded-lg object-contain shadow-2xl select-none"
        />

        {/* Next Arrow */}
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

  // FULL-TERMINAL INLINE PROJECT DETAILS VIEW
  if (selectedProject) {
    const otherProjects = projects.filter((p) => p._id !== selectedProject._id);

    return (
      <div ref={rootRef} className="w-full space-y-6">
        {lightboxPortal}

        {/* Sticky Top Bar inside Terminal: matches Terminal Header bg, frosted blur & borders */}
        <div className="terminal-header-bar sticky -top-5 z-20 -mx-5 flex flex-wrap items-center justify-between gap-3 px-5 py-3 sm:-top-6 sm:-mx-7 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={handleBackToList}
            >
              Back to Projects
            </Button>
            <span className="hidden truncate font-mono text-xs opacity-65 md:inline">
              ./projects/<span className="terminal-accent-text">{selectedProject.slug}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link href={`/projects/${selectedProject.slug}`}>
              <Button variant="outline" size="sm" leftIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
                Full Page
              </Button>
            </Link>
            {selectedProject.repoUrl && (
              <a href={selectedProject.repoUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary" size="sm" leftIcon={<Github className="h-3.5 w-3.5" />}>
                  Source
                </Button>
              </a>
            )}
            {selectedProject.liveUrl && (
              <a href={selectedProject.liveUrl} target="_blank" rel="noopener noreferrer">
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

        {/* Project Title, Summary & Tags */}
        <div className="space-y-3">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {selectedProject.title}
          </h1>

          <p className="max-w-3xl text-sm leading-relaxed opacity-85 sm:text-base">
            {selectedProject.summary}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {selectedProject.techTags.map((tag, i) => (
              <span
                key={`${tag}-${i}`}
                className="terminal-accent-soft rounded-md border px-2.5 py-1 font-mono text-xs"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Hero Video or Full Uncropped Click-to-Fullscreen Thumbnail */}
        {selectedProject.videoUrl ? (
          <div className="overflow-hidden rounded-xl border border-white/15 bg-black shadow-xl">
            <video
              key={selectedProject.videoUrl}
              src={selectedProject.videoUrl}
              poster={
                selectedProject.thumbnailUrl && !isVideoMediaUrl(selectedProject.thumbnailUrl)
                  ? selectedProject.thumbnailUrl
                  : undefined
              }
              controls
              className="block h-auto w-full"
            />
          </div>
        ) : selectedProject.thumbnailUrl && isVideoMediaUrl(selectedProject.thumbnailUrl) ? (
          <div className="overflow-hidden rounded-xl border border-white/15 bg-black shadow-xl">
            <video
              key={selectedProject.thumbnailUrl}
              src={selectedProject.thumbnailUrl}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="block h-auto w-full"
            />
          </div>
        ) : (
          selectedProject.thumbnailUrl && (
            <div
              role="button"
              tabIndex={0}
              onClick={() =>
                openFullscreenImage(selectedProject.thumbnailUrl, selectedProject.title)
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  openFullscreenImage(selectedProject.thumbnailUrl, selectedProject.title);
                }
              }}
              title="Click to view fullscreen"
              className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-white/15 bg-slate-950/60 shadow-xl"
            >
              <img
                src={selectedProject.thumbnailUrl}
                alt={selectedProject.title}
                className="block h-auto w-full object-contain transition duration-300 group-hover:brightness-105"
              />
              <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5 terminal-accent-text" />
                View Fullscreen
              </span>
            </div>
          )
        )}

        {/* Full Rich HTML Case Study Content (inline <img> tags are also click-to-fullscreen) */}
        <div
          onClick={handleRichContentClick}
          className="rich-content rounded-xl border border-white/10 bg-black/25 p-5 text-sm leading-relaxed sm:p-6 sm:text-[15px]"
          dangerouslySetInnerHTML={{ __html: selectedProject.content }}
        />

        {/* Media Gallery (Click main image to view fullscreen) */}
        {selectedProject.gallery && selectedProject.gallery.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-mono text-xs terminal-accent-text">
              <ImageIcon className="h-4 w-4" />
              Media Gallery ({selectedProject.gallery.length}) — click any image for fullscreen
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                const current = selectedProject.gallery[activeGalleryIdx];
                if (current) openFullscreenImage(current.url, current.caption);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  const current = selectedProject.gallery[activeGalleryIdx];
                  if (current) openFullscreenImage(current.url, current.caption);
                }
              }}
              className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-white/10 bg-black/40"
            >
              <img
                src={selectedProject.gallery[activeGalleryIdx]?.url}
                alt={selectedProject.gallery[activeGalleryIdx]?.caption || 'Gallery preview'}
                className="block h-auto max-h-[520px] w-full object-contain"
              />
              <span className="pointer-events-none absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-2.5 py-1 font-mono text-[11px] text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5 terminal-accent-text" />
                Fullscreen
              </span>
              {selectedProject.gallery[activeGalleryIdx]?.caption && (
                <p className="border-t border-white/10 px-4 py-2.5 font-mono text-xs opacity-75">
                  {selectedProject.gallery[activeGalleryIdx].caption}
                </p>
              )}
            </div>

            {selectedProject.gallery.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {selectedProject.gallery.map((img, idx) => (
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
                      alt={img.caption || `Thumbnail ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Other Projects Section at the Bottom */}
        {otherProjects.length > 0 && (
          <div className="space-y-4 border-t border-white/15 pt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Other Projects</h3>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
                onClick={handleBackToList}
              >
                All Projects ({projects.length})
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {otherProjects.map((proj) => (
                <ProjectCard
                  key={proj._id}
                  project={proj}
                  onSelect={openCaseStudy}
                  compact
                />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // DEFAULT PROJECTS GRID LIST
  return (
    <div ref={rootRef} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
        <h2 className="text-xl font-bold">Projects &amp; Case Studies</h2>
        <div className="flex items-center gap-2">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs transition hover:border-[var(--terminal-accent)]/50 hover:text-[var(--terminal-accent)]"
          >
            <span>All Pages</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 font-mono text-xs opacity-75">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project._id} project={project} onSelect={openCaseStudy} />
        ))}
      </div>
    </div>
  );
};
