'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronRight, GripVertical, RotateCcw } from 'lucide-react';
import { SectionId } from '../../types';
import { usePortfolio } from '../../context/PortfolioContext';
import { useAuth } from '../../context/AuthContext';
import { getSectionMeta, SECTIONS_META } from '../../data/sectionsMeta';
import {
  hexToRgbString,
  loadLocalTerminalPrefs,
  saveLocalTerminalPrefs,
} from '../../services/themeStorage';
import { AboutSection } from '../sections/AboutSection';
import { ExperienceSection } from '../sections/ExperienceSection';
import { ProjectsSection } from '../sections/ProjectsSection';
import { SkillsSection } from '../sections/SkillsSection';
import { EducationSection } from '../sections/EducationSection';
import { TestimonialsSection } from '../sections/TestimonialsSection';
import { QuoteSection } from '../sections/QuoteSection';
import { ContactSection } from '../sections/ContactSection';

interface TerminalWindowProps {
  activeSection: SectionId;
  onSelectSection: (section: SectionId) => void;
  minimized: boolean;
  onMinimize: () => void;
  onRestore: () => void;
}

interface CommandFeedback {
  command: string;
  lines: string[];
  isError?: boolean;
}

const MIN_WIDTH_VW = 60;
const MAX_WIDTH_VW = 90;
const DEFAULT_WIDTH_VW = 60;

const clampWidthVw = (vw: number) =>
  Math.round(Math.max(MIN_WIDTH_VW, Math.min(MAX_WIDTH_VW, vw)) * 10) / 10;

export const TerminalWindow: React.FC<TerminalWindowProps> = ({
  activeSection,
  onSelectSection,
  minimized,
  onMinimize,
}) => {
  const router = useRouter();
  const { data, activeDock } = usePortfolio();
  const { isAuthenticated, user } = useAuth();
  const isAuthorizedAdmin = Boolean(isAuthenticated && user?.role === 'admin');
  const { config } = data;

  const [hasEntered, setHasEntered] = useState(false);
  const [widthVw, setWidthVw] = useState<number>(DEFAULT_WIDTH_VW);
  const hasHydratedWidthRef = useRef(false);

  useEffect(() => {
    const saved = loadLocalTerminalPrefs().windowWidthVw;
    if (typeof saved === 'number') {
      setWidthVw(clampWidthVw(saved));
    }
    hasHydratedWidthRef.current = true;
  }, []);
  const [isResizing, setIsResizing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Trigger smooth macOS spring entrance on initial mount
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setHasEntered(true));
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragState = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const resizeState = useRef<{
    active: boolean;
    side: 'left' | 'right';
    startX: number;
    origWidthVw: number;
  }>({
    active: false,
    side: 'right',
    startX: 0,
    origWidthVw: DEFAULT_WIDTH_VW,
  });

  const [cmdInput, setCmdInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [feedback, setFeedback] = useState<CommandFeedback | null>(null);
  const [dropdownDismissed, setDropdownDismissed] = useState(false);
  const [selectedSuggestionIdx, setSelectedSuggestionIdx] = useState(0);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const visibleMetas = SECTIONS_META.filter((s) => config.visibleSections[s.id] !== false);
  const currentMeta = getSectionMeta(activeSection);

  interface CommandSuggestion {
    cmd: string;
    label: string;
    description: string;
    kind: 'section' | 'utility';
  }

  const suggestions: CommandSuggestion[] = (() => {
    const raw = cmdInput.trim().toLowerCase();
    if (!raw || dropdownDismissed) return [];

    const sectionItems: CommandSuggestion[] = visibleMetas.map((m) => ({
      cmd: m.command,
      label: m.label,
      description: m.description,
      kind: 'section',
    }));

    // Typing "." or "./" shows all available section commands
    if (raw === '.' || raw === './') {
      return sectionItems;
    }

    const stripped = raw.startsWith('./') ? raw.slice(2) : raw;

    const matchingSections = sectionItems.filter(
      (item) =>
        item.cmd.toLowerCase().includes(raw) ||
        item.label.toLowerCase().startsWith(stripped) ||
        item.cmd.toLowerCase().slice(2).startsWith(stripped)
    );

    const utilityItems: CommandSuggestion[] = [
      { cmd: 'help', label: 'Help', description: 'Show all available commands', kind: 'utility' },
      { cmd: 'clear', label: 'Clear', description: 'Clear command output notice', kind: 'utility' },
      ...(isAuthorizedAdmin
        ? [
            {
              cmd: 'admin',
              label: 'Admin CMS',
              description: 'Open Admin Dashboard',
              kind: 'utility' as const,
            },
          ]
        : []),
    ];

    const matchingUtilities = raw.startsWith('./')
      ? []
      : utilityItems.filter((u) => u.cmd.startsWith(raw));

    return [...matchingSections, ...matchingUtilities];
  })();

  const isDropdownOpen = suggestions.length > 0;

  // Keep highlighted suggestion index valid whenever input changes
  useEffect(() => {
    setSelectedSuggestionIdx(0);
  }, [cmdInput]);

  // Scroll terminal output smoothly to top when changing sections
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeSection]);

  // Unified mouse move / mouse up handlers for dragging window & resizing width (60vw–90vw)
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (resizeState.current.active) {
        const dxPx = e.clientX - resizeState.current.startX;
        const signedDxPx = resizeState.current.side === 'right' ? dxPx : -dxPx;
        // Centered window grows symmetrically on both sides so edge tracks cursor 1:1
        const deltaVw = ((signedDxPx * 2) / Math.max(window.innerWidth, 320)) * 100;
        const nextVw = clampWidthVw(resizeState.current.origWidthVw + deltaVw);
        setWidthVw(nextVw);
        return;
      }

      if (dragState.current.dragging) {
        const dx = e.clientX - dragState.current.startX;
        const dy = e.clientY - dragState.current.startY;
        setOffset({
          x: Math.max(-220, Math.min(220, dragState.current.origX + dx)),
          y: Math.max(-40, Math.min(100, dragState.current.origY + dy)),
        });
      }
    };

    const handleMouseUp = () => {
      if (resizeState.current.active) {
        resizeState.current.active = false;
        setIsResizing(false);
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
      if (dragState.current.dragging) {
        dragState.current.dragging = false;
        setIsDragging(false);
        document.body.style.userSelect = '';
        document.body.style.cursor = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Persist resized terminal width to localStorage
  useEffect(() => {
    if (!isResizing && hasHydratedWidthRef.current) {
      saveLocalTerminalPrefs({ windowWidthVw: widthVw });
    }
  }, [widthVw, isResizing]);

  const handleHeaderMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'grabbing';
    dragState.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const startResize = (side: 'left' | 'right') => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    resizeState.current = {
      active: true,
      side,
      startX: e.clientX,
      origWidthVw: widthVw,
    };
    setIsResizing(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'ew-resize';
  };

  const resetWindowLayout = () => {
    setOffset({ x: 0, y: 0 });
    setWidthVw(DEFAULT_WIDTH_VW);
    saveLocalTerminalPrefs({ windowWidthVw: DEFAULT_WIDTH_VW });
  };

  const executeCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();

    setHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIdx(-1);
    setCmdInput('');
    setDropdownDismissed(false);

    if (lower === 'clear' || lower === 'cls') {
      setFeedback(null);
      return;
    }

    if (lower === 'help' || lower === '?') {
      const helpLines = [
        'Quick navigation — type a section name (with or without "./") or type "./" for a menu:',
        ...visibleMetas.map(
          (m) => `  ${m.command.padEnd(16)} (or ${m.id.padEnd(12)}) — ${m.description}`
        ),
      ];
      if (isAuthorizedAdmin) {
        helpLines.push(`  ${'admin'.padEnd(32)} — Open Admin CMS Dashboard`);
      }
      helpLines.push(`  ${'help'.padEnd(32)} — Show this command list`);
      helpLines.push(`  ${'clear'.padEnd(32)} — Clear command notice`);

      setFeedback({
        command: trimmed,
        lines: helpLines,
      });
      return;
    }

    if (lower === 'ls' || lower === 'dir') {
      setFeedback({
        command: trimmed,
        lines: [visibleMetas.map((m) => m.command).join('   ')],
      });
      return;
    }

    if (
      isAuthorizedAdmin &&
      (lower === 'admin' || lower === 'sudo admin' || lower === './admin')
    ) {
      router.push('/admin');
      return;
    }

    const normalized = lower.startsWith('./') ? lower.slice(2) : lower;

    const matched = visibleMetas.find(
      (m) =>
        m.id === normalized ||
        m.command.toLowerCase() === lower ||
        m.path.toLowerCase() === normalized ||
        m.aliases.includes(lower) ||
        m.aliases.includes(normalized)
    );

    if (matched) {
      setFeedback(null);
      onSelectSection(matched.id);
      return;
    }

    setFeedback({
      command: trimmed,
      isError: true,
      lines: [
        `Command not found: "${trimmed}". Type "./" to pick a section or type "help" to view all commands.`,
      ],
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Keyboard navigation inside suggestions dropdown
    if (isDropdownOpen) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedSuggestionIdx((prev) => (prev + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedSuggestionIdx(
          (prev) => (prev - 1 + suggestions.length) % suggestions.length
        );
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const chosen = suggestions[selectedSuggestionIdx] || suggestions[0];
        if (chosen) {
          executeCommand(chosen.cmd);
        }
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const chosen = suggestions[selectedSuggestionIdx] || suggestions[0];
        if (chosen) {
          setCmdInput(chosen.cmd);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setDropdownDismissed(true);
        return;
      }
    }

    // Command history when dropdown is closed
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setDropdownDismissed(true);
      setCmdInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setCmdInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setDropdownDismissed(true);
        setCmdInput(history[next]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const q = cmdInput.trim().toLowerCase();
      if (!q) {
        setDropdownDismissed(false);
        setCmdInput('./');
        return;
      }
      const candidate = visibleMetas.find(
        (m) => m.command.toLowerCase().startsWith(q) || m.id.startsWith(q)
      );
      if (candidate) setCmdInput(candidate.command);
    }
  };

  const isModified =
    offset.x !== 0 || offset.y !== 0 || Math.abs(widthVw - DEFAULT_WIDTH_VW) > 0.5;

  const isClosed = minimized || !hasEntered;
  const isInteracting = isDragging || isResizing;

  const dockTransformOrigin: Record<typeof activeDock.position, string> = {
    bottom: '50% 100%',
    top: '50% 0%',
    left: '0% 50%',
    right: '100% 50%',
  };

  const closedTransform = (() => {
    if (!hasEntered && !minimized) {
      return `translate3d(${offset.x}px, calc(${offset.y}px + 28px), 0) scale(0.9, 0.9)`;
    }
    switch (activeDock.position) {
      case 'top':
        return `translate3d(${offset.x}px, calc(${offset.y}px - 34vh), 0) scale(0.22, 0.14)`;
      case 'left':
        return `translate3d(calc(${offset.x}px - 40vw), ${offset.y}px, 0) scale(0.14, 0.22)`;
      case 'right':
        return `translate3d(calc(${offset.x}px + 40vw), ${offset.y}px, 0) scale(0.14, 0.22)`;
      case 'bottom':
      default:
        return `translate3d(${offset.x}px, calc(${offset.y}px + 38vh), 0) scale(0.22, 0.14)`;
    }
  })();

  const windowTransition = isInteracting
    ? 'none'
    : isClosed
      ? 'transform 360ms cubic-bezier(0.4, 0, 0.2, 1), opacity 250ms cubic-bezier(0.4, 0, 1, 1), visibility 0ms linear 360ms'
      : 'transform 460ms cubic-bezier(0.16, 1, 0.3, 1), opacity 300ms cubic-bezier(0, 0, 0.2, 1), visibility 0ms linear 0ms';

  const hasDragOffset = offset.x !== 0 || offset.y !== 0;

  return (
    <section
      aria-label="Interactive Terminal Portfolio"
      aria-hidden={minimized}
      className={`terminal-surface relative flex h-[76vh] max-h-[calc(100vh-9.5rem)] min-h-[460px] w-full flex-col overflow-hidden md:w-[var(--term-width)] md:min-w-[60vw] md:max-w-[90vw] ${
        isResizing ? 'ring-2 ring-[var(--terminal-accent)]/60' : ''
      } ${isClosed ? 'pointer-events-none select-none' : ''}`}
      style={
        {
          '--term-width': `${widthVw}vw`,
          backgroundColor: `rgba(${hexToRgbString(config.theme.bgColor)}, ${config.theme.bgOpacity})`,
          backdropFilter: `blur(${config.theme.blurPx}px)`,
          WebkitBackdropFilter: `blur(${config.theme.blurPx}px)`,
          borderRadius: `${config.theme.borderRadius}px`,
          color: config.theme.textColor,
          willChange: isClosed || isInteracting ? 'transform, opacity' : 'auto',
          transformOrigin: dockTransformOrigin[activeDock.position],
          transform: isClosed
            ? closedTransform
            : hasDragOffset
              ? `translate3d(${offset.x}px, ${offset.y}px, 0)`
              : 'none',
          opacity: isClosed ? 0 : 1,
          visibility: isClosed ? 'hidden' : 'visible',
          transition: windowTransition,
        } as React.CSSProperties
      }
    >
      {/* Left Edge Drag-to-Resize Handle (60vw – 90vw) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize terminal width from left edge"
        title="Drag to resize width (60% – 90%)"
        onMouseDown={startResize('left')}
        className="group absolute top-10 bottom-10 left-0 z-20 hidden w-3 cursor-ew-resize items-center justify-start md:flex"
      >
        <span
          className={`ml-0.5 h-14 w-1 rounded-full transition-all duration-150 ${
            isResizing
              ? 'terminal-accent-bg opacity-100'
              : 'bg-white/20 opacity-0 group-hover:opacity-90'
          }`}
        />
      </div>

      {/* Right Edge Drag-to-Resize Handle (60vw – 90vw) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize terminal width from right edge"
        title="Drag to resize width (60% – 90%)"
        onMouseDown={startResize('right')}
        className="group absolute top-10 right-0 bottom-10 z-20 hidden w-3 cursor-ew-resize items-center justify-end md:flex"
      >
        <span
          className={`mr-0.5 h-14 w-1 rounded-full transition-all duration-150 ${
            isResizing
              ? 'terminal-accent-bg opacity-100'
              : 'bg-white/20 opacity-0 group-hover:opacity-90'
          }`}
        />
      </div>

      {/* OS-Style Window Title Bar */}
      <div
        onMouseDown={handleHeaderMouseDown}
        className={`flex shrink-0 items-center justify-between border-b border-white/10 bg-black/25 px-4 py-2.5 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab active:cursor-grabbing'
        }`}
      >
        {/* macOS Traffic Light Window Control Dots */}
        <div className="group/lights flex items-center gap-2">
          <button
            type="button"
            onClick={onMinimize}
            title="Close / Minimize to Dock"
            aria-label="Close terminal window"
            className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500/95 text-[9px] font-bold text-rose-950/80 transition hover:brightness-110"
          >
            <span className="leading-none opacity-0 transition-opacity group-hover/lights:opacity-100">
              ×
            </span>
          </button>
          <button
            type="button"
            onClick={resetWindowLayout}
            title="Reset position & width"
            aria-label="Reset window layout"
            className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400/95 text-[9px] font-bold text-amber-950/80 transition hover:brightness-110"
          >
            <span className="leading-none opacity-0 transition-opacity group-hover/lights:opacity-100">
              −
            </span>
          </button>
          <span
            title="Drag left or right window edges to resize (60vw – 90vw)"
            className="h-3.5 w-3.5 rounded-full bg-emerald-400/75"
          />
        </div>

        {/* Customizable Terminal Prompt Title */}
        <div className="mx-2 truncate font-mono text-xs sm:text-[13px]">
          <span className="font-semibold terminal-accent-text">
            {config.username}@{config.hostname}
          </span>
          <span className="opacity-60">:</span>
          <span className="opacity-90">~/{currentMeta.path}</span>
          <span className="ml-1 opacity-60">$</span>
        </div>

        {/* Right Window Resize Indicator & Reset Utility */}
        <div className="flex items-center gap-1.5">
          <span
            title="Drag left or right edge to resize width between 60% and 90%"
            className={`hidden items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] transition md:inline-flex ${
              isResizing
                ? 'terminal-accent-soft border font-semibold'
                : 'bg-white/5 opacity-55'
            }`}
          >
            <GripVertical className="h-3 w-3" />
            {Math.round(widthVw)}%
          </span>
          {isModified && (
            <button
              type="button"
              onClick={resetWindowLayout}
              title="Reset position & default width"
              aria-label="Reset terminal layout"
              className="rounded-md p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Active Command Echo Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.02] px-5 py-2 font-mono text-xs">
        <div className="flex items-center gap-1.5">
          <span className="terminal-accent-text">
            {config.username}@{config.hostname}
          </span>
          <span className="opacity-50">:~$</span>
          <span className="font-medium">{currentMeta.command}</span>
        </div>

        <div className="hidden items-center gap-1.5 md:flex">
          {visibleMetas.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => {
                setFeedback(null);
                if (sec.id === activeSection) {
                  onMinimize();
                  return;
                }
                onSelectSection(sec.id);
              }}
              className={`rounded-md px-2 py-0.5 text-[11px] transition ${
                sec.id === activeSection
                  ? 'terminal-accent-soft border'
                  : 'opacity-60 hover:bg-white/10 hover:opacity-100'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </div>

      {/* Rich Terminal Body Output */}
      <div
        ref={bodyRef}
        className={`terminal-scroll flex-1 ${
          activeSection === 'about' && !feedback
            ? 'overflow-y-auto px-5 py-4 sm:px-6 sm:py-4 md:overflow-hidden'
            : 'overflow-y-auto px-5 py-5 sm:px-7 sm:py-6'
        }`}
      >
        {/* Optional CLI Feedback Banner (from help / ls / unknown cmd) */}
        {feedback && (
          <div
            className={`mb-5 rounded-xl border p-3.5 font-mono text-xs ${
              feedback.isError
                ? 'border-rose-500/35 bg-rose-950/50 text-rose-200'
                : 'border-white/15 bg-black/35 text-slate-200'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between opacity-75">
              <span>$ {feedback.command}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-[11px] underline hover:opacity-100"
              >
                clear
              </button>
            </div>
            <pre className="whitespace-pre-wrap leading-relaxed">{feedback.lines.join('\n')}</pre>
          </div>
        )}

        {activeSection === 'about' && (
          <AboutSection about={data.about} onNavigateSection={onSelectSection} />
        )}
        {activeSection === 'experience' && <ExperienceSection experiences={data.experiences} />}
        {activeSection === 'projects' && <ProjectsSection projects={data.projects} />}
        {activeSection === 'skills' && <SkillsSection skills={data.skills} />}
        {activeSection === 'education' && <EducationSection education={data.education} />}
        {activeSection === 'testimonials' && (
          <TestimonialsSection testimonials={data.testimonials} />
        )}
        {activeSection === 'quote' && <QuoteSection />}
        {activeSection === 'contact' && <ContactSection contact={data.contact} />}
      </div>

      {/* Interactive Command Line Input Bar + Autocomplete Dropdown */}
      <div className="relative shrink-0">
        {isDropdownOpen && (
          <div
            role="listbox"
            aria-label="Command suggestions"
            className="terminal-header-bar absolute right-3 bottom-full left-3 z-30 mb-2 overflow-hidden rounded-xl border border-white/15 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[10px] opacity-70">
              <span>SECTIONS &amp; COMMANDS</span>
              <span>↑↓ navigate · Enter open · Esc close</span>
            </div>
            <ul className="terminal-scroll max-h-60 overflow-y-auto py-1">
              {suggestions.map((item, idx) => {
                const isSelected = idx === selectedSuggestionIdx;
                return (
                  <li key={item.cmd} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onMouseEnter={() => setSelectedSuggestionIdx(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        executeCommand(item.cmd);
                      }}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left font-mono text-xs transition ${
                        isSelected
                          ? 'terminal-accent-soft border-y'
                          : 'border-y border-transparent hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-semibold terminal-accent-text">{item.cmd}</span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] opacity-80">
                          {item.label}
                        </span>
                      </div>
                      <span className="hidden truncate text-[11px] opacity-70 sm:inline">
                        {item.description}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeCommand(cmdInput);
          }}
          className="flex items-center gap-2 border-t border-white/10 bg-black/30 px-4 py-2.5 font-mono text-xs sm:text-sm"
        >
          <ChevronRight className="h-4 w-4 shrink-0 terminal-accent-text" />
          <span className="hidden shrink-0 opacity-65 sm:inline">
            {config.username}@{config.hostname}:~$
          </span>
          <input
            ref={inputRef}
            type="text"
            value={cmdInput}
            onChange={(e) => {
              setCmdInput(e.target.value);
              setDropdownDismissed(false);
            }}
            onKeyDown={handleKeyDown}
            placeholder='Type "./" to browse sections, or type "projects", "skills", "help"...'
            aria-label="Terminal command input"
            aria-expanded={isDropdownOpen}
            aria-autocomplete="list"
            className="flex-1 bg-transparent text-inherit placeholder-slate-400/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setDropdownDismissed(false);
              setCmdInput(cmdInput === './' ? '' : './');
              inputRef.current?.focus();
            }}
            title="Show section commands"
            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] opacity-75 transition hover:border-white/25 hover:bg-white/10 hover:opacity-100"
          >
            ./
          </button>
          <span className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] opacity-55 sm:inline">
            ↑↓ · Enter ↵
          </span>
        </form>
      </div>
    </section>
  );
};
