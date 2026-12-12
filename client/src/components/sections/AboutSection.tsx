import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Github,
  Image as ImageIcon,
  Linkedin,
  Mail,
  Terminal,
} from 'lucide-react';
import { AboutData, SectionId } from '../../types';
import { usePortfolio } from '../../context/PortfolioContext';
import { Button } from '../ui';
import { TechBadge } from '../ui/TechLogos';

interface AboutSectionProps {
  about: AboutData;
  onNavigateSection: (section: SectionId) => void;
}

const DEFAULT_NEOFETCH_IMAGE =
  'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=900&q=85';

const ARCH_ASCII_ART = `                   -\`
                  .o+\`
                 \`ooo/
                \`+oooo:
               \`+oooooo:
               -+oooooo+:
             \`/:-:++oooo+:
            \`/++++/+++++++:
           \`/++++++++++++++:
          \`/+++ooooooooooooo/\`
         ./ooosssso++osssssso+\`
        .oossssso-\`\`\`\`/ossssss+\`
       -osssssso.      :ssssssso.
      :osssssss/        osssso+++.
     /ossssssss/        +ssssooo/-
   \`/ossssso+/:-        -:/+osssso+-
  \`+sso+:-\`                 \`.-/+oso:
 \`++:.                           \`-/+/
 .\`                                 \`/`;

function formatDisplayLink(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}

export const AboutSection: React.FC<AboutSectionProps> = ({ about, onNavigateSection }) => {
  const { data } = usePortfolio();
  const { username, hostname, workspaceLabel } = data.config;
  const [graphicMode, setGraphicMode] = useState<'image' | 'ascii'>('image');

  const lastLogin = useMemo(() => {
    const now = new Date();
    return now.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  }, []);

  const promptTitle = `${username}@${hostname}`;
  const divider = '-'.repeat(Math.max(14, promptTitle.length));
  const imageSrc = about.avatarUrl || DEFAULT_NEOFETCH_IMAGE;

  return (
    <div className="space-y-6 font-mono">
      {/* Authentic Arch TTY Header */}
      <div className="space-y-0.5 text-xs leading-relaxed opacity-80">
        <p>{workspaceLabel} 6.12.0-arch1-1 (tty1)</p>
        <p className="opacity-70">Last login: {lastLogin} on tty1</p>
        <p className="pt-1 text-[13px] opacity-100">
          <span className="opacity-65">[</span>
          <span className="font-semibold terminal-accent-text">{promptTitle}</span>
          <span className="opacity-65"> ~]$ </span>
          <span className="font-medium">neofetch</span>
        </p>
      </div>

      {/* Main Arch Neofetch Two-Column Split: Image/Arch Logo Left + Metrics & CTAs Right */}
      <div className="flex flex-col items-start gap-7 md:flex-row md:gap-9">
        {/* LEFT: Terminal-Framed Image or Arch Linux ASCII Logo */}
        <div className="flex w-full shrink-0 flex-col items-center md:w-[270px]">
          {graphicMode === 'image' ? (
            <div className="group relative w-full max-w-[270px] overflow-hidden rounded-lg border border-white/15 bg-black/50 p-1.5 shadow-2xl">
              <span
                className="pointer-events-none absolute top-0 left-0 h-3 w-3 border-t-2 border-l-2"
                style={{ borderColor: 'var(--terminal-accent)' }}
              />
              <span
                className="pointer-events-none absolute top-0 right-0 h-3 w-3 border-t-2 border-r-2"
                style={{ borderColor: 'var(--terminal-accent)' }}
              />
              <span
                className="pointer-events-none absolute bottom-0 left-0 h-3 w-3 border-b-2 border-l-2"
                style={{ borderColor: 'var(--terminal-accent)' }}
              />
              <span
                className="pointer-events-none absolute right-0 bottom-0 h-3 w-3 border-r-2 border-b-2"
                style={{ borderColor: 'var(--terminal-accent)' }}
              />

              <div className="relative aspect-[4/4.4] w-full overflow-hidden rounded bg-slate-950">
                <img
                  src={imageSrc}
                  alt={about.fullName || promptTitle}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-20"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(0deg, rgba(0,0,0,0.45) 0px, rgba(0,0,0,0.45) 1px, transparent 1px, transparent 3px)',
                  }}
                />
                <div className="absolute right-2 bottom-2 left-2 flex items-center justify-between rounded bg-black/70 px-2 py-1 text-[10px] backdrop-blur-sm">
                  <span className="truncate terminal-accent-text">
                    {about.monogram ? `${about.monogram.toLowerCase()}.png` : 'profile.png'}
                  </span>
                  <span className="opacity-70">kitty-img</span>
                </div>
              </div>
            </div>
          ) : (
            <pre className="w-full max-w-[270px] overflow-x-hidden py-1 text-[10px] leading-[1.22] font-bold select-none terminal-accent-text sm:text-[11px]">
              {ARCH_ASCII_ART}
            </pre>
          )}

          {/* Switch between Uploaded Image & Arch Linux ASCII Logo */}
          <div className="mt-2.5 flex items-center gap-1 rounded-md border border-white/10 bg-black/30 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setGraphicMode('image')}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition ${
                graphicMode === 'image'
                  ? 'terminal-accent-soft border'
                  : 'opacity-60 hover:opacity-100'
              }`}
            >
              <ImageIcon className="h-3 w-3" />
              IMAGE
            </button>
            <button
              type="button"
              onClick={() => setGraphicMode('ascii')}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 transition ${
                graphicMode === 'ascii'
                  ? 'terminal-accent-soft border'
                  : 'opacity-60 hover:opacity-100'
              }`}
            >
              <Terminal className="h-3 w-3" />
              ARCH
            </button>
          </div>
        </div>

        {/* RIGHT: Clean Neofetch Profile Specs + Resume & Contact Me CTAs */}
        <div className="min-w-0 flex-1 space-y-1 text-xs sm:text-[13px]">
          <div className="text-sm font-bold tracking-tight sm:text-[15px]">
            <span className="terminal-accent-text">{username}</span>
            <span className="opacity-80">@</span>
            <span className="terminal-accent-text">{hostname}</span>
          </div>
          <div className="pb-1.5 text-xs opacity-50 select-none">{divider}</div>

          <dl className="space-y-2 leading-snug">
            <div className="flex flex-wrap gap-x-2">
              <dt className="shrink-0 font-bold terminal-accent-text">Name:</dt>
              <dd className="min-w-0 flex-1 font-semibold">{about.fullName}</dd>
            </div>

            <div className="flex flex-wrap gap-x-2">
              <dt className="shrink-0 font-bold terminal-accent-text">Job Title:</dt>
              <dd className="min-w-0 flex-1 font-medium">{about.jobTitle}</dd>
            </div>

            {about.focusOn && (
              <div className="flex flex-wrap gap-x-2">
                <dt className="shrink-0 font-bold terminal-accent-text">Focus On:</dt>
                <dd className="min-w-0 flex-1 opacity-90">{about.focusOn}</dd>
              </div>
            )}

            {about.stack && (
              <div className="flex flex-wrap gap-x-2">
                <dt className="shrink-0 font-bold terminal-accent-text">Stack:</dt>
                <dd className="min-w-0 flex-1 opacity-90">{about.stack}</dd>
              </div>
            )}

            <div className="flex flex-wrap gap-x-2">
              <dt className="shrink-0 font-bold terminal-accent-text">Location:</dt>
              <dd className="opacity-90">{about.location}</dd>
            </div>

            <div className="flex flex-wrap gap-x-2">
              <dt className="shrink-0 font-bold terminal-accent-text">Remote:</dt>
              <dd
                className={`inline-flex items-center gap-1.5 ${
                  about.availableForRemote ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    about.availableForRemote ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span>{about.remoteStatusText || 'Available for remote work'}</span>
              </dd>
            </div>

            <div className="flex flex-wrap gap-x-2">
              <dt className="shrink-0 font-bold terminal-accent-text">Experience:</dt>
              <dd className="font-semibold opacity-95">{about.experienceYears}</dd>
            </div>

            {(about.githubUrl || about.linkedinUrl) && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5">
                {about.githubUrl && (
                  <a
                    href={about.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={formatDisplayLink(about.githubUrl)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs transition hover:border-white/25 hover:bg-white/10"
                  >
                    <Github className="h-3.5 w-3.5 terminal-accent-text" />
                    <span className="font-semibold">GitHub</span>
                    <ExternalLink className="h-3 w-3 opacity-65" />
                  </a>
                )}

                {about.linkedinUrl && (
                  <a
                    href={about.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={formatDisplayLink(about.linkedinUrl)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs transition hover:border-white/25 hover:bg-white/10"
                  >
                    <Linkedin className="h-3.5 w-3.5 terminal-accent-text" />
                    <span className="font-semibold">LinkedIn</span>
                    <ExternalLink className="h-3 w-3 opacity-65" />
                  </a>
                )}
              </div>
            )}
          </dl>

          {/* CTA Buttons (Resume button renders only when a PDF resume has been uploaded) */}
          <div className="flex flex-wrap items-center gap-3 pt-4 font-sans">
            {about.resumeUrl?.trim() && (
              <a
                href={about.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex"
              >
                <Button
                  variant="accent"
                  size="md"
                  leftIcon={<FileText className="h-4 w-4" />}
                  rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                >
                  Resume
                </Button>
              </a>
            )}

            <Button
              variant={about.resumeUrl?.trim() ? 'outline' : 'accent'}
              size="md"
              leftIcon={<Mail className="h-4 w-4" />}
              onClick={() => onNavigateSection('contact')}
            >
              Contact Me
            </Button>
          </div>
        </div>
      </div>

      {/* Tools & Technologies Logo Strip (Built-in + Visible Custom Tools) */}
      {((about.tools && about.tools.length > 0) ||
        (about.customTools && about.customTools.some((t) => t.visible))) && (
        <div className="space-y-3 border-t border-white/10 pt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold terminal-accent-text">
              // CORE_TOOLS_&amp;_INFRASTRUCTURE
            </span>
            <span className="hidden items-center gap-1 opacity-60 sm:inline-flex">
              <span>[{promptTitle} ~]$</span>
              <span className="inline-block h-3.5 w-2 animate-pulse terminal-accent-bg" />
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2">
            {(about.tools || []).map((tool, idx) => (
              <TechBadge key={`builtin-${tool}-${idx}`} name={tool} />
            ))}
            {(about.customTools || [])
              .filter((ct) => ct.visible)
              .map((ct) => (
                <TechBadge key={ct.id} name={ct.name} logoUrl={ct.logoUrl} />
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
