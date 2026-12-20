'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink, FolderGit2, Github } from 'lucide-react';
import type { ProjectItem } from '@/types';
import { isVideoMediaUrl } from '@/utils/mediaValidation';

export interface ProjectCardProps {
  project: ProjectItem;
  /** Optional click handler for inline case-study preview (used inside Terminal). When omitted, the card navigates directly to `/projects/[slug]`. */
  onSelect?: (project: ProjectItem) => void;
  /** Compact variant for denser 3-column related-projects grids. */
  compact?: boolean;
}

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  onSelect,
  compact = false,
}) => {
  const isVideoThumb = Boolean(project.thumbnailUrl && isVideoMediaUrl(project.thumbnailUrl));
  const projectHref = `/projects/${project.slug}`;
  const visibleTags = project.techTags.slice(0, compact ? 2 : 3);
  const remainingTags = project.techTags.length - visibleTags.length;

  const stopProp = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!onSelect) return;
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(project);
    }
  };

  return (
    <article
      onClick={onSelect ? () => onSelect(project) : undefined}
      onKeyDown={handleCardKeyDown}
      tabIndex={onSelect ? 0 : undefined}
      role={onSelect ? 'button' : undefined}
      aria-label={onSelect ? `Preview ${project.title}` : undefined}
      className="project-showcase-card group relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl bg-slate-950 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--terminal-accent)]"
    >
      {/* Full-bleed stretched link when no inline onSelect handler is provided */}
      {!onSelect && (
        <Link
          href={projectHref}
          aria-label={`View ${project.title} case study`}
          className="absolute inset-0 z-10"
        />
      )}

      {/* Full-Bleed Thumbnail Image or Video covering 100% of the parent card */}
      {project.thumbnailUrl ? (
        isVideoThumb ? (
          <video
            src={project.thumbnailUrl}
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.06]"
          />
        ) : (
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.06]"
          />
        )
      ) : (
        <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full opacity-20 blur-3xl"
            style={{ backgroundColor: 'var(--terminal-accent)' }}
          />
          <FolderGit2 className="h-11 w-11 text-white/25 transition-transform duration-500 group-hover:scale-110" />
        </div>
      )}

      {/* Crisp subtle inner edge ring (Dribbble shot frame polish) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] rounded-2xl ring-1 ring-inset ring-white/10 transition-colors duration-300 group-hover:ring-white/20"
      />

      {/* Dribbble-Style Hover Overlay — ALL text, description, tags & actions hidden until hover */}
      <div
        className={`pointer-events-none absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-[#030712]/96 via-[#030712]/74 to-[#030712]/28 opacity-0 backdrop-blur-[2px] transition-all duration-300 ease-out group-hover:opacity-100 group-focus-within:opacity-100 ${
          compact ? 'p-3.5' : 'p-4 sm:p-5'
        }`}
      >
        {/* Top Bar: Floating Tech Pills */}
        <div className="flex flex-wrap items-center gap-1.5 -translate-y-2 transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-within:translate-y-0">
          {visibleTags.map((tag, i) => (
            <span
              key={`${tag}-${i}`}
              className="rounded-full border border-white/15 bg-black/50 px-2.5 py-0.5 font-mono text-[10px] font-medium text-white/90 backdrop-blur-md"
            >
              {tag}
            </span>
          ))}
          {remainingTags > 0 && (
            <span className="rounded-full border border-white/15 bg-black/45 px-2 py-0.5 font-mono text-[10px] text-white/75 backdrop-blur-md">
              +{remainingTags}
            </span>
          )}
        </div>

        {/* Bottom Content: Title, Description & Action Bar */}
        <div className="translate-y-3 space-y-2.5 transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-within:translate-y-0">
          <div className="space-y-1">
            <h3
              className={`font-bold leading-snug tracking-tight text-white drop-shadow-sm ${
                compact ? 'line-clamp-1 text-sm sm:text-[15px]' : 'line-clamp-1 text-base sm:text-lg'
              }`}
            >
              <Link
                href={projectHref}
                onClick={stopProp}
                className="pointer-events-none transition-colors hover:text-[var(--terminal-accent)] group-hover:pointer-events-auto group-focus-within:pointer-events-auto"
              >
                {project.title}
              </Link>
            </h3>
            <p
              className={`leading-relaxed text-slate-200/85 ${
                compact ? 'line-clamp-2 text-[11px]' : 'line-clamp-2 text-xs sm:text-[13px]'
              }`}
            >
              {project.summary}
            </p>
          </div>

          {/* Interactive CTA Row inside Thumbnail */}
          <div className="pointer-events-none flex items-center justify-between gap-2 border-t border-white/15 pt-2.5 group-hover:pointer-events-auto group-focus-within:pointer-events-auto">
            <Link
              href={projectHref}
              onClick={stopProp}
              className="group/cta inline-flex items-center gap-1.5 rounded-full border border-[var(--terminal-accent)]/45 bg-[var(--terminal-accent)]/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-white backdrop-blur-md transition-all duration-200 hover:border-[var(--terminal-accent)] hover:bg-[var(--terminal-accent)] hover:text-slate-950"
            >
              <span>{compact ? 'Case study' : 'View case study'}</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5" />
            </Link>

            <div className="flex items-center gap-1.5" onClick={stopProp}>
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`View ${project.title} source code`}
                  title="View Code"
                  className={`inline-flex items-center justify-center gap-1 rounded-full border border-white/20 bg-white/12 font-mono text-[11px] font-medium text-white backdrop-blur-md transition-all duration-200 hover:border-white hover:bg-white hover:text-slate-950 ${
                    compact ? 'h-7 w-7 p-0' : 'px-2.5 py-1.5'
                  }`}
                >
                  <Github className="h-3.5 w-3.5 shrink-0" />
                  {!compact && <span className="hidden sm:inline">Code</span>}
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${project.title} live website`}
                  title="Live Preview"
                  className={`inline-flex items-center justify-center gap-1 rounded-full border border-white/20 bg-white/12 font-mono text-[11px] font-medium text-white backdrop-blur-md transition-all duration-200 hover:border-[var(--terminal-accent)] hover:bg-[var(--terminal-accent)] hover:text-slate-950 ${
                    compact ? 'h-7 w-7 p-0' : 'px-2.5 py-1.5'
                  }`}
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  {!compact && <span className="hidden sm:inline">Live</span>}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
