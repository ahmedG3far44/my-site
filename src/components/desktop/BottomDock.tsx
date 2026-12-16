'use client';

import React from 'react';
import {
  User,
  Briefcase,
  FolderKanban,
  Cpu,
  GraduationCap,
  MessageSquareQuote,
  Handshake,
  Mail,
  ShieldCheck,
  LayoutGrid,
} from 'lucide-react';
import Link from 'next/link';
import { DockConfig, SectionId, VisibleSections } from '../../types';
import { SECTIONS_META } from '../../data/sectionsMeta';
import { usePortfolio } from '../../context/PortfolioContext';
import { useAuth } from '../../context/AuthContext';
import { hexToRgbString } from '../../services/themeStorage';

interface BottomDockProps {
  activeSection: SectionId;
  visibleSections: VisibleSections;
  onSelectSection: (section: SectionId) => void;
  terminalMinimized: boolean;
  dockOverride?: DockConfig;
}

const SECTION_ICONS: Record<SectionId, React.ReactNode> = {
  about: <User className="h-5 w-5" />,
  experience: <Briefcase className="h-5 w-5" />,
  projects: <FolderKanban className="h-5 w-5" />,
  skills: <Cpu className="h-5 w-5" />,
  education: <GraduationCap className="h-5 w-5" />,
  testimonials: <MessageSquareQuote className="h-5 w-5" />,
  quote: <Handshake className="h-5 w-5" />,
  contact: <Mail className="h-5 w-5" />,
};

export const BottomDock: React.FC<BottomDockProps> = ({
  activeSection,
  visibleSections,
  onSelectSection,
  terminalMinimized,
  dockOverride,
}) => {
  const { activeDock } = usePortfolio();
  const { isAuthenticated, user } = useAuth();
  const isAuthorizedAdmin = Boolean(isAuthenticated && user?.role === 'admin');
  const dock = dockOverride || activeDock;
  const items = SECTIONS_META.filter((s) => visibleSections[s.id] !== false);

  const isVertical = dock.position === 'left' || dock.position === 'right';
  const isFloating = dock.layoutMode === 'floating';
  const isFull = dock.widthMode === 'full';

  // Outer wrapper positioning around viewport
  const wrapperPositionClass = (() => {
    if (dock.position === 'bottom') {
      return `fixed right-0 left-0 bottom-0 z-30 flex justify-center ${
        isFloating ? 'pb-3 px-3' : 'p-0'
      }`;
    }
    if (dock.position === 'top') {
      return `fixed right-0 left-0 top-12 z-30 flex justify-center ${
        isFloating ? 'pt-2 px-3' : 'pt-0 px-0'
      }`;
    }
    if (dock.position === 'left') {
      return `fixed top-12 bottom-0 left-0 z-30 flex items-center ${
        isFloating ? 'pl-3 py-3' : 'p-0'
      }`;
    }
    // right
    return `fixed top-12 bottom-0 right-0 z-30 flex items-center ${
      isFloating ? 'pr-3 py-3' : 'p-0'
    }`;
  })();

  // Dock surface styles (bg, opacity, blur, radius, OS style accents)
  const effectiveRadius = !isFloating && isFull ? 0 : dock.borderRadius;
  const dockSurfaceStyle: React.CSSProperties = {
    backgroundColor: `rgba(${hexToRgbString(dock.bgColor)}, ${dock.bgOpacity})`,
    backdropFilter: `blur(${dock.blurPx}px)`,
    WebkitBackdropFilter: `blur(${dock.blurPx}px)`,
    borderRadius: `${effectiveRadius}px`,
  };

  // Extra OS-specific border/shadow styling
  const styleAccentClass = (() => {
    switch (dock.style) {
      case 'windows':
        return 'border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.55)]';
      case 'ubuntu':
        return 'border-orange-400/20 shadow-[0_16px_45px_rgba(0,0,0,0.65)]';
      case 'cyber':
        return 'border-[var(--terminal-accent)]/55 shadow-[0_0_24px_rgba(56,189,248,0.2)]';
      case 'minimal':
        return 'border-white/10 shadow-[0_14px_35px_rgba(0,0,0,0.4)]';
      case 'macos':
      default:
        return 'border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.6)]';
    }
  })();

  // Item button shape & hover behavior per OS style
  const getItemButtonClass = (isActive: boolean) => {
    const base =
      'group relative flex shrink-0 items-center justify-center transition-all duration-200 select-none';

    const sizing = dock.showLabels && !isVertical ? 'h-10 px-3 gap-2' : 'h-11 w-11';

    if (dock.style === 'windows') {
      return `${base} ${sizing} rounded-md border ${
        isActive
          ? 'border-white/15 bg-white/15 text-white'
          : 'border-transparent bg-transparent text-slate-200 hover:bg-white/10 hover:text-white'
      }`;
    }

    if (dock.style === 'ubuntu') {
      return `${base} ${sizing} rounded-lg border ${
        isActive
          ? 'border-orange-500/50 bg-orange-500/20 text-orange-200'
          : 'border-white/5 bg-white/[0.04] text-slate-200 hover:bg-white/12 hover:text-white'
      }`;
    }

    if (dock.style === 'cyber') {
      return `${base} ${sizing} rounded-none border font-mono ${
        isActive
          ? 'terminal-accent-soft border shadow-[0_0_12px_var(--terminal-accent)]'
          : 'border-white/15 bg-black/40 text-slate-300 hover:border-[var(--terminal-accent)] hover:text-white'
      }`;
    }

    if (dock.style === 'minimal') {
      return `${base} ${sizing} rounded-full border ${
        isActive
          ? 'terminal-accent-soft border'
          : 'border-transparent bg-transparent text-slate-300 hover:bg-white/10 hover:text-white'
      }`;
    }

    // macOS Glass default
    const hoverLift = isVertical
      ? dock.position === 'left'
        ? 'hover:translate-x-1 hover:scale-105'
        : 'hover:-translate-x-1 hover:scale-105'
      : dock.position === 'top'
        ? 'hover:translate-y-1 hover:scale-105'
        : 'hover:-translate-y-1.5 hover:scale-110';

    return `${base} ${sizing} rounded-xl border ${hoverLift} ${
      isActive
        ? 'terminal-accent-soft border shadow-lg'
        : 'border-white/10 bg-white/[0.07] text-slate-200 hover:border-white/25 hover:bg-white/15 hover:text-white'
    }`;
  };

  // Tooltip direction based on Dock position
  const tooltipPosClass = (() => {
    if (dock.position === 'top') return 'top-full mt-2.5 left-1/2 -translate-x-1/2';
    if (dock.position === 'left') return 'left-full ml-3 top-1/2 -translate-y-1/2';
    if (dock.position === 'right') return 'right-full mr-3 top-1/2 -translate-y-1/2';
    return 'bottom-full mb-2.5 left-1/2 -translate-x-1/2';
  })();

  // Active indicator bar/dot per OS style & orientation
  const renderActiveIndicator = (minimizedState = false) => {
    const colorClass = dock.style === 'ubuntu' ? 'bg-orange-500' : 'terminal-accent-bg';
    const stateClass = minimizedState
      ? 'opacity-45 scale-75 transition-all duration-200'
      : 'opacity-100 scale-100 transition-all duration-200';

    if (dock.style === 'windows') {
      return isVertical ? (
        <span
          className={`absolute ${
            dock.position === 'left' ? 'left-0.5' : 'right-0.5'
          } h-4 w-[3px] rounded-full ${colorClass} ${stateClass}`}
        />
      ) : (
        <span
          className={`absolute bottom-0.5 h-[3px] w-4 rounded-full ${colorClass} ${stateClass}`}
        />
      );
    }

    if (dock.style === 'ubuntu') {
      return isVertical ? (
        <span
          className={`absolute ${
            dock.position === 'left' ? '-left-1.5' : '-right-1.5'
          } h-5 w-1 rounded-full ${colorClass} ${stateClass}`}
        />
      ) : (
        <span className={`absolute -bottom-1 h-1 w-5 rounded-full ${colorClass} ${stateClass}`} />
      );
    }

    return isVertical ? (
      <span
        className={`absolute ${
          dock.position === 'left' ? '-left-1.5' : '-right-1.5'
        } h-1.5 w-1.5 rounded-full ${colorClass} ${stateClass}`}
      />
    ) : (
      <span
        className={`absolute -bottom-1.5 h-1.5 w-1.5 rounded-full ${colorClass} ${stateClass}`}
      />
    );
  };

  const navSizingClass = isVertical
    ? `flex-col ${isFull ? 'h-full justify-center' : 'h-fit'}`
    : `flex-row ${isFull ? 'w-full justify-center' : 'w-fit max-w-[calc(100vw-1.5rem)]'}`;

  return (
    <div className={`pointer-events-none ${wrapperPositionClass}`}>
      <nav
        aria-label="Desktop Dock"
        style={dockSurfaceStyle}
        className={`no-scrollbar pointer-events-auto flex items-center gap-1.5 border px-2.5 py-2 transition-all duration-200 sm:gap-2 sm:px-3 ${navSizingClass} ${styleAccentClass} ${
          isVertical ? 'overflow-visible' : 'flex-wrap justify-center overflow-visible'
        }`}
      >
        {/* Windows Start Emblem for authentic Windows 11 taskbar feel */}
        {dock.style === 'windows' && (
          <>
            <button
              type="button"
              onClick={() => onSelectSection('about')}
              title="Start / About"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-sky-400 transition hover:bg-white/10"
            >
              <LayoutGrid className="h-5 w-5" />
            </button>
            <span
              className={
                isVertical ? 'my-0.5 h-px w-6 bg-white/15' : 'mx-0.5 h-6 w-px bg-white/15'
              }
            />
          </>
        )}

        {items.map((section) => {
          const isCurrent = activeSection === section.id;
          const isActive = isCurrent && !terminalMinimized;
          const isMinimizedCurrent = isCurrent && terminalMinimized;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSelectSection(section.id)}
              className={getItemButtonClass(isActive)}
              aria-label={section.label}
              aria-pressed={isActive}
            >
              {SECTION_ICONS[section.id]}
              {dock.showLabels && !isVertical && (
                <span className="hidden text-xs font-medium sm:inline">{section.label}</span>
              )}

              {/* Hover Tooltip (no clipping because overflow-visible & no scrollbar) */}
              {!dock.showLabels && (
                <span
                  className={`pointer-events-none absolute z-50 hidden rounded-lg border border-white/15 bg-slate-950/95 px-2.5 py-1 font-mono text-[11px] whitespace-nowrap text-slate-100 opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 sm:block ${tooltipPosClass}`}
                >
                  {section.label}
                </span>
              )}

              {(isActive || isMinimizedCurrent) && renderActiveIndicator(isMinimizedCurrent)}
            </button>
          );
        })}

        {isAuthorizedAdmin && (
          <>
            <span
              className={
                isVertical
                  ? 'my-0.5 h-px w-7 shrink-0 bg-white/15'
                  : 'mx-0.5 h-7 w-px shrink-0 bg-white/15'
              }
            />

            <Link
              href="/admin"
              aria-label="Open Admin CMS Dashboard"
              className={getItemButtonClass(false)}
            >
              <ShieldCheck className="h-5 w-5 text-sky-400" />
              {dock.showLabels && !isVertical && (
                <span className="hidden text-xs font-medium text-sky-300 sm:inline">Admin</span>
              )}
              {!dock.showLabels && (
                <span
                  className={`pointer-events-none absolute z-50 hidden rounded-lg border border-white/15 bg-slate-950/95 px-2.5 py-1 font-mono text-[11px] whitespace-nowrap text-sky-300 opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 sm:block ${tooltipPosClass}`}
                >
                  Admin CMS
                </span>
              )}
            </Link>
          </>
        )}
      </nav>
    </div>
  );
};
