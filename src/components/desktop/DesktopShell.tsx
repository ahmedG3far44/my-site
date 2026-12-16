'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Palette,
  ShieldCheck,
  Terminal as TerminalIcon,
  Wifi,
  WifiOff,
  BatteryFull,
  Clock,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { useAuth } from '../../context/AuthContext';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import { hexToRgbString } from '../../services/themeStorage';
import { DynamicIcon } from '../ui';
import { QuickThemePopover } from './QuickThemePopover';

interface DesktopShellProps {
  children: React.ReactNode;
  terminalMinimized: boolean;
  onRestoreTerminal: () => void;
}

export const DesktopShell: React.FC<DesktopShellProps> = ({
  children,
  terminalMinimized,
  onRestoreTerminal,
}) => {
  const {
    data,
    activeWallpaperUrl,
    activeWallpaperMediaType,
    activeDock,
    activeTopBar,
  } = usePortfolio();
  const { isAuthenticated, user } = useAuth();
  const isAuthorizedAdmin = Boolean(isAuthenticated && user?.role === 'admin');
  const { config } = data;
  const sys = useSystemStatus();
  const [themeOpen, setThemeOpen] = useState(false);

  const topBarStyle: React.CSSProperties = {
    backgroundColor: `rgba(${hexToRgbString(activeTopBar.bgColor)}, ${activeTopBar.bgOpacity})`,
    backdropFilter: `blur(${activeTopBar.blurPx}px)`,
    WebkitBackdropFilter: `blur(${activeTopBar.blurPx}px)`,
    borderRadius: `${activeTopBar.borderRadius}px`,
    paddingTop: `${activeTopBar.paddingY}px`,
    paddingBottom: `${activeTopBar.paddingY}px`,
    color: activeTopBar.textColor,
  };

  // Adapt workspace padding so the terminal never overlaps the Dock in any position
  const mainDockPaddingClass = (() => {
    if (activeDock.position === 'top') return 'pt-20 pb-8 px-3 sm:px-6';
    if (activeDock.position === 'left') return 'pt-6 pb-8 pl-20 pr-3 sm:pl-24 sm:pr-6';
    if (activeDock.position === 'right') return 'pt-6 pb-8 pr-20 pl-3 sm:pr-24 sm:pl-6';
    return 'pt-5 pb-24 px-3 sm:px-6';
  })();

  const isVideoBg = activeWallpaperMediaType === 'video' && Boolean(activeWallpaperUrl);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-slate-950">
      {/* Static Image Desktop Wallpaper (fixed layer so backdrop-filter always samples it cleanly) */}
      {!isVideoBg && activeWallpaperUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${activeWallpaperUrl})` }}
        />
      )}

      {/* Animated MP4 / WebM Desktop Background */}
      {isVideoBg && (
        <video
          key={activeWallpaperUrl}
          src={activeWallpaperUrl}
          autoPlay
          loop
          muted
          playsInline
          className="pointer-events-none fixed inset-0 h-full w-full object-cover"
        />
      )}

      {/* Subtle atmospheric vignette for contrast */}
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-slate-950/45 via-slate-950/20 to-slate-950/60" />

      {/* Top Desktop Header Bar */}
      <div className={`relative z-30 w-full ${activeTopBar.floating ? 'px-3 pt-2.5 sm:px-4' : ''}`}>
        <header
          style={topBarStyle}
          className={`flex w-full items-center justify-between gap-2 px-3.5 text-xs transition-all duration-200 sm:px-5 ${
            activeTopBar.floating
              ? 'border border-white/15 shadow-lg'
              : 'border-b border-white/10'
          }`}
        >
          {/* Top-Left Customizable Brand Mark */}
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex items-center gap-2 font-mono font-semibold">
              {config.logoImageUrl ? (
                <img
                  src={config.logoImageUrl}
                  alt={config.logoText}
                  className="h-5 w-5 rounded object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/10 terminal-accent-text">
                  <DynamicIcon name={config.logoIcon || 'Terminal'} className="h-3.5 w-3.5" />
                </span>
              )}
              <span className="truncate">{config.logoText}</span>
            </div>

            <span className="hidden h-3.5 w-px bg-white/15 md:inline-block" />
            <span className="hidden truncate font-mono text-[11px] opacity-75 md:inline-block">
              {config.workspaceLabel}
            </span>
          </div>

          {/* Center System Status Telemetry (Date/Time) */}
          <div className="hidden items-center gap-3 font-mono text-[11px] lg:flex">
            {activeTopBar.showDateTime && (
              <span className="inline-flex items-center gap-1.5 opacity-90">
                <Clock className="h-3.5 w-3.5 text-slate-300" />
                <span>
                  {sys.dateStr} · {sys.timeStr}
                </span>
              </span>
            )}
          </div>

          {/* Top-Right System Widgets + Theme + Admin */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {terminalMinimized && (
              <button
                type="button"
                onClick={onRestoreTerminal}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-400/35 bg-sky-500/20 px-2 py-1 font-mono text-[11px] text-sky-200 transition hover:bg-sky-500/30"
              >
                <TerminalIcon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Restore</span>
              </button>
            )}

            {/* Wi-Fi */}
            {activeTopBar.showWifi && (
              <span
                title={sys.isOnline ? 'Wi-Fi Connected' : 'Offline'}
                className="hidden items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-1 sm:inline-flex"
              >
                {sys.isOnline ? (
                  <Wifi className="h-3.5 w-3.5 text-slate-200" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-slate-400" />
                )}
              </span>
            )}

            {/* Battery Percentage */}
            {activeTopBar.showBattery && (
              <span
                title="Battery 100%"
                className="hidden items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 font-mono text-[11px] md:inline-flex"
              >
                <BatteryFull className="h-3.5 w-3.5 text-slate-200" />
                <span>{sys.batteryLevel}%</span>
              </span>
            )}

            {/* Theme Quick Switcher & Admin Link — icon-only with smooth hover tooltips, visible ONLY to authorized admins */}
            {isAuthorizedAdmin && (
              <>
                <div className="group relative inline-flex">
                  <button
                    type="button"
                    aria-label="Theme"
                    onClick={() => setThemeOpen((prev) => !prev)}
                    className={`inline-flex items-center justify-center rounded-md px-1.5 py-1 text-slate-200 transition-colors duration-200 ${
                      themeOpen ? 'bg-white/20' : 'bg-white/[0.06] hover:bg-white/15'
                    }`}
                  >
                    <Palette className="h-3.5 w-3.5 text-slate-200" />
                  </button>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-full left-1/2 z-50 mt-2 -translate-x-1/2 translate-y-1 scale-95 whitespace-nowrap rounded-lg border border-white/15 bg-slate-950/90 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-100 opacity-0 shadow-xl backdrop-blur-md transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100"
                  >
                    Theme
                  </span>
                </div>

                <div className="group relative inline-flex">
                  <Link
                    href="/admin"
                    aria-label="Admin"
                    className="inline-flex items-center justify-center rounded-md bg-white/[0.06] px-1.5 py-1 text-slate-200 transition-colors duration-200 hover:bg-white/15"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-200" />
                  </Link>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute top-full right-0 z-50 mt-2 translate-y-1 scale-95 whitespace-nowrap rounded-lg border border-white/15 bg-slate-950/90 px-2.5 py-1 font-mono text-[11px] font-medium text-slate-100 opacity-0 shadow-xl backdrop-blur-md transition-all duration-200 ease-out group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100"
                  >
                    Admin
                  </span>
                </div>
              </>
            )}
          </div>
        </header>
      </div>

      {isAuthorizedAdmin && (
        <QuickThemePopover isOpen={themeOpen} onClose={() => setThemeOpen(false)} />
      )}

      {/* Desktop Canvas Content */}
      <main
        className={`relative z-10 flex flex-1 items-center justify-center transition-all duration-200 ${mainDockPaddingClass}`}
      >
        {children}
      </main>
    </div>
  );
};
