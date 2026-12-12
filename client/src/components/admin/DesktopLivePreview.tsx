import React from 'react';
import {
  Wifi,
  WifiOff,
  BatteryFull,
  CloudSun,
  Clock,
  MapPin,
  User,
  Briefcase,
  FolderKanban,
  Cpu,
  GraduationCap,
  MessageSquareQuote,
  Mail,
  ShieldCheck,
  LayoutGrid,
} from 'lucide-react';
import { SectionId, SiteConfig } from '../../types';
import { SECTIONS_META } from '../../data/sectionsMeta';
import { hexToRgbString } from '../../services/themeStorage';
import { isVideoMediaUrl } from '../../utils/mediaValidation';
import { useSystemStatus } from '../../hooks/useSystemStatus';
import { usePortfolio } from '../../context/PortfolioContext';
import { DynamicIcon } from '../ui';

interface DesktopLivePreviewProps {
  config: SiteConfig;
}

const MINI_ICONS: Record<SectionId, React.ReactNode> = {
  about: <User className="h-3.5 w-3.5" />,
  experience: <Briefcase className="h-3.5 w-3.5" />,
  projects: <FolderKanban className="h-3.5 w-3.5" />,
  skills: <Cpu className="h-3.5 w-3.5" />,
  education: <GraduationCap className="h-3.5 w-3.5" />,
  testimonials: <MessageSquareQuote className="h-3.5 w-3.5" />,
  contact: <Mail className="h-3.5 w-3.5" />,
};

export const DesktopLivePreview: React.FC<DesktopLivePreviewProps> = ({ config }) => {
  const sys = useSystemStatus();
  const { data } = usePortfolio();
  const activeWp =
    config.wallpapers.find((w) => w.id === config.activeWallpaperId) || config.wallpapers[0];
  const isVideoWp = Boolean(activeWp && isVideoMediaUrl(activeWp.url, activeWp.mediaType));

  const { theme, dock, topBar, visibleSections } = config;
  const visibleItems = SECTIONS_META.filter((s) => visibleSections[s.id] !== false);

  const isVerticalDock = dock.position === 'left' || dock.position === 'right';
  const isFloatingDock = dock.layoutMode === 'floating';
  const isFullDock = dock.widthMode === 'full';
  const effectiveDockRadius = !isFloatingDock && isFullDock ? 0 : Math.min(dock.borderRadius, 22);

  // Mini Top Bar CSS (matches real DesktopHeader)
  const topBarStyle: React.CSSProperties = {
    backgroundColor: `rgba(${hexToRgbString(topBar.bgColor)}, ${topBar.bgOpacity})`,
    backdropFilter: `blur(${topBar.blurPx}px)`,
    WebkitBackdropFilter: `blur(${topBar.blurPx}px)`,
    borderRadius: `${Math.min(topBar.borderRadius, 16)}px`,
    paddingTop: `${Math.max(3, Math.round(topBar.paddingY * 0.65))}px`,
    paddingBottom: `${Math.max(3, Math.round(topBar.paddingY * 0.65))}px`,
    color: topBar.textColor,
  };

  // Mini Dock CSS (matches real BottomDock)
  const dockStyle: React.CSSProperties = {
    backgroundColor: `rgba(${hexToRgbString(dock.bgColor)}, ${dock.bgOpacity})`,
    backdropFilter: `blur(${dock.blurPx}px)`,
    WebkitBackdropFilter: `blur(${dock.blurPx}px)`,
    borderRadius: `${effectiveDockRadius}px`,
    borderColor:
      dock.style === 'ubuntu'
        ? 'rgba(251, 146, 60, 0.35)'
        : dock.style === 'cyber'
          ? `color-mix(in srgb, ${theme.accentColor} 60%, transparent)`
          : 'rgba(255, 255, 255, 0.2)',
  };

  const getMiniDockItemClass = (isActive: boolean) => {
    const base = 'relative flex items-center justify-center transition-all';
    const size = dock.showLabels && !isVerticalDock ? 'h-6 px-1.5 gap-1' : 'h-7 w-7';

    if (dock.style === 'windows') {
      return `${base} ${size} rounded ${isActive ? 'bg-white/20 text-white' : 'text-slate-200/85'}`;
    }
    if (dock.style === 'ubuntu') {
      return `${base} ${size} rounded-md ${
        isActive ? 'bg-orange-500/25 text-orange-200' : 'bg-white/5 text-slate-200'
      }`;
    }
    if (dock.style === 'cyber') {
      return `${base} ${size} rounded-none border`;
    }
    if (dock.style === 'minimal') {
      return `${base} ${size} rounded-full ${
        isActive ? 'bg-white/20 text-white' : 'text-slate-300'
      }`;
    }
    return `${base} ${size} rounded-lg border ${
      isActive
        ? 'border-white/30 bg-white/20 text-white'
        : 'border-white/10 bg-white/[0.08] text-slate-200'
    }`;
  };

  const getMiniDockItemStyle = (isActive: boolean): React.CSSProperties | undefined => {
    if (dock.style !== 'cyber') return undefined;
    return isActive
      ? {
          borderColor: theme.accentColor,
          backgroundColor: `color-mix(in srgb, ${theme.accentColor} 20%, transparent)`,
          color: theme.accentColor,
        }
      : {
          borderColor: 'rgba(255, 255, 255, 0.15)',
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          color: '#cbd5e1',
        };
  };

  const renderDock = () => (
    <div
      style={dockStyle}
      className={`no-scrollbar flex items-center justify-center gap-1 border p-1.5 shadow-xl transition-all duration-200 ${
        isVerticalDock
          ? `flex-col ${isFullDock ? 'h-full' : 'h-fit'}`
          : `flex-row ${isFullDock ? 'w-full' : 'w-fit'}`
      }`}
    >
      {dock.style === 'windows' && (
        <span
          className="flex h-6 w-6 items-center justify-center rounded"
          style={{ color: theme.accentColor }}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
        </span>
      )}

      {visibleItems.map((sec, idx) => {
        const isActive = idx === 0;
        return (
          <div
            key={sec.id}
            className={getMiniDockItemClass(isActive)}
            style={getMiniDockItemStyle(isActive)}
            title={sec.label}
          >
            {MINI_ICONS[sec.id]}
            {dock.showLabels && !isVerticalDock && (
              <span className="text-[9px] font-medium">{sec.label}</span>
            )}
            {isActive && (
              <span
                className="absolute rounded-full"
                style={{
                  backgroundColor: dock.style === 'ubuntu' ? '#f97316' : theme.accentColor,
                  ...(isVerticalDock
                    ? {
                        width: '3px',
                        height: dock.style === 'windows' || dock.style === 'ubuntu' ? '12px' : '5px',
                        [dock.position === 'left' ? 'left' : 'right']: '-2px',
                      }
                    : {
                        height: '2.5px',
                        width: dock.style === 'windows' || dock.style === 'ubuntu' ? '12px' : '5px',
                        bottom: '-1px',
                      }),
                }}
              />
            )}
          </div>
        );
      })}

      <span
        className={isVerticalDock ? 'h-px w-4 bg-white/15' : 'h-4 w-px bg-white/15'}
      />
      <div
        className={getMiniDockItemClass(false)}
        style={getMiniDockItemStyle(false)}
        title="Admin"
      >
        <ShieldCheck className="h-3.5 w-3.5" style={{ color: theme.accentColor }} />
      </div>
    </div>
  );

  const previewAvatar =
    data.about?.avatarUrl ||
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=75';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <h2 className="font-mono text-xs font-semibold tracking-wider text-slate-200 uppercase">
            Live Desktop Preview
          </h2>
        </div>
        <span className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-400">
          {dock.style} · {dock.position} · {dock.layoutMode}
        </span>
      </div>

      {/* Desktop Monitor Viewport Frame (isolated from Admin Dashboard theme overrides) */}
      <div
        className="live-desktop-preview-scope overflow-hidden rounded-2xl border border-slate-700/90"
        style={{ backgroundColor: '#020617', color: '#f1f5f9' }}
      >
        <div
          className="relative flex h-[470px] w-full flex-col overflow-hidden bg-cover bg-center transition-all duration-300"
          style={{
            backgroundImage: !isVideoWp && activeWp?.url ? `url(${activeWp.url})` : undefined,
          }}
        >
          {isVideoWp && activeWp?.url && (
            <video
              key={activeWp.url}
              src={activeWp.url}
              autoPlay
              loop
              muted
              playsInline
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
          )}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(2,6,23,0.35) 0%, rgba(2,6,23,0) 50%, rgba(2,6,23,0.55) 100%)',
            }}
          />

          {/* Live Top Bar Preview */}
          <div className={`relative z-20 w-full ${topBar.floating ? 'px-2.5 pt-2' : ''}`}>
            <div
              style={{
                ...topBarStyle,
                borderColor: topBar.floating
                  ? 'rgba(255, 255, 255, 0.15)'
                  : 'rgba(255, 255, 255, 0.1)',
              }}
              className={`flex w-full items-center justify-between gap-2 px-2.5 text-[10px] transition-all duration-200 ${
                topBar.floating ? 'border shadow-md' : 'border-b'
              }`}
            >
              {/* Brand */}
              <div className="flex min-w-0 items-center gap-1.5 font-mono font-semibold">
                {config.logoImageUrl ? (
                  <img
                    src={config.logoImageUrl}
                    alt={config.logoText}
                    className="h-3.5 w-3.5 rounded object-cover"
                  />
                ) : (
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-white/10"
                    style={{ color: theme.accentColor }}
                  >
                    <DynamicIcon name={config.logoIcon} className="h-2.5 w-2.5" />
                  </span>
                )}
                <span className="truncate">{config.logoText}</span>
              </div>

              {/* Center Date/Time + Location */}
              <div className="hidden items-center gap-1.5 font-mono text-[9px] opacity-90 sm:flex">
                {topBar.showDateTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5 text-slate-300" />
                    {sys.dateStr} {sys.timeStr}
                  </span>
                )}
                {topBar.showTimezone && (
                  <span className="inline-flex items-center gap-0.5 opacity-80">
                    <MapPin className="h-2.5 w-2.5 text-slate-300" />
                    {topBar.locationLabel ? `${topBar.locationLabel.slice(0, 10)} ` : ''}
                    {sys.utcOffset}
                  </span>
                )}
              </div>

              {/* Right Telemetry: Temp, Wifi, Battery */}
              <div className="flex shrink-0 items-center gap-1.5 font-mono text-[9px]">
                {topBar.showTemperature && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1 py-0.5">
                    <CloudSun className="h-2.5 w-2.5 text-slate-200" />
                    {topBar.temperatureText || '22°C'}
                  </span>
                )}
                {topBar.showWifi && (
                  <span className="inline-flex items-center">
                    {sys.isOnline ? (
                      <Wifi className="h-2.5 w-2.5 text-slate-200" />
                    ) : (
                      <WifiOff className="h-2.5 w-2.5 text-slate-400" />
                    )}
                  </span>
                )}
                {topBar.showBattery && (
                  <span className="inline-flex items-center gap-0.5">
                    <BatteryFull className="h-2.5 w-2.5 text-slate-200" />
                    {sys.batteryLevel}%
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Desktop Body with Adaptive Dock Slot */}
          <div className="relative z-10 flex min-h-0 flex-1 flex-col">
            {/* Top Dock Slot */}
            {dock.position === 'top' && (
              <div
                className={`flex w-full justify-center ${
                  isFloatingDock ? 'px-2.5 pt-2' : 'p-0'
                }`}
              >
                {renderDock()}
              </div>
            )}

            {/* Middle Row: Left Dock + Terminal + Right Dock */}
            <div className="flex min-h-0 flex-1 items-stretch">
              {dock.position === 'left' && (
                <div
                  className={`flex items-center ${isFloatingDock ? 'py-2 pl-2' : 'p-0'}`}
                >
                  {renderDock()}
                </div>
              )}

              {/* Terminal Window Preview */}
              <div className="flex min-w-0 flex-1 items-center justify-center p-4">
                <div
                  className="w-full max-w-md overflow-hidden border shadow-2xl transition-all duration-200"
                  style={{
                    backgroundColor: `rgba(${hexToRgbString(theme.bgColor)}, ${theme.bgOpacity})`,
                    backdropFilter: `blur(${theme.blurPx}px)`,
                    WebkitBackdropFilter: `blur(${theme.blurPx}px)`,
                    borderRadius: `${theme.borderRadius}px`,
                    color: theme.textColor,
                    borderColor: `color-mix(in srgb, ${theme.accentColor} 20%, rgba(255, 255, 255, 0.14))`,
                  }}
                >
                  {/* Window Header */}
                  <div
                    className="flex items-center justify-between border-b bg-black/25 px-3 py-2"
                    style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
                  >
                    <div className="flex gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: '#f43f5e' }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: '#fbbf24' }}
                      />
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: '#34d399' }}
                      />
                    </div>
                    <span className="truncate font-mono text-[10px]">
                      <span style={{ color: theme.accentColor }}>
                        {config.username}@{config.hostname}
                      </span>
                      :~/about$
                    </span>
                    <span className="w-6" />
                  </div>

                  {/* Window Content (Mini Arch Neofetch Preview) */}
                  <div className="space-y-2.5 p-3.5 font-mono text-[10px]">
                    <div className="opacity-80">
                      <span className="opacity-60">[</span>
                      <span style={{ color: theme.accentColor }}>
                        {config.username}@{config.hostname}
                      </span>
                      <span className="opacity-60"> ~]$ </span>
                      <span>./about</span>
                    </div>

                    <div className="flex items-start gap-3">
                      {/* Mini Left Image Slot */}
                      <div
                        className="h-24 w-20 shrink-0 overflow-hidden rounded border p-0.5"
                        style={{
                          backgroundColor: '#020617',
                          borderColor: `color-mix(in srgb, ${theme.accentColor} 55%, transparent)`,
                        }}
                      >
                        <img
                          src={previewAvatar}
                          alt="Neofetch preview"
                          className="h-full w-full rounded-sm object-cover"
                        />
                      </div>

                      {/* Mini Right Specs */}
                      <div className="min-w-0 flex-1 space-y-0.5 text-[9.5px] leading-tight">
                        <p className="truncate font-bold" style={{ color: theme.accentColor }}>
                          {config.username}@{config.hostname}
                        </p>
                        <p className="opacity-45">------------</p>
                        <p className="truncate">
                          <span className="font-bold" style={{ color: theme.accentColor }}>
                            Name:{' '}
                          </span>
                          {data.about?.fullName || config.logoText}
                        </p>
                        <p className="truncate">
                          <span className="font-bold" style={{ color: theme.accentColor }}>
                            Role:{' '}
                          </span>
                          {data.about?.jobTitle || config.workspaceLabel}
                        </p>
                        <p className="truncate">
                          <span className="font-bold" style={{ color: theme.accentColor }}>
                            Term:{' '}
                          </span>
                          {Math.round(theme.bgOpacity * 100)}% / {theme.blurPx}px
                        </p>
                        <p className="truncate">
                          <span className="font-bold" style={{ color: theme.accentColor }}>
                            Dock:{' '}
                          </span>
                          {dock.style} ({dock.position})
                        </p>

                        {/* Mini ANSI Color Swatches */}
                        <div className="flex pt-1.5">
                          {['#b91c1c', '#15803d', '#b45309', '#1d4ed8', '#9333ea', theme.accentColor, '#cbd5e1'].map(
                            (c, i) => (
                              <span
                                key={i}
                                className="h-2.5 w-3.5"
                                style={{ backgroundColor: c }}
                              />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {dock.position === 'right' && (
                <div
                  className={`flex items-center ${isFloatingDock ? 'py-2 pr-2' : 'p-0'}`}
                >
                  {renderDock()}
                </div>
              )}
            </div>

            {/* Bottom Dock Slot */}
            {dock.position === 'bottom' && (
              <div
                className={`flex w-full justify-center ${
                  isFloatingDock ? 'px-2.5 pb-2.5' : 'p-0'
                }`}
              >
                {renderDock()}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Token Summary */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 font-mono text-[10px] text-slate-400">
        <div>
          <p className="text-slate-500">TERMINAL</p>
          <p className="mt-0.5 text-slate-200">
            {theme.bgColor} · {Math.round(theme.bgOpacity * 100)}%
          </p>
        </div>
        <div>
          <p className="text-slate-500">DOCK</p>
          <p className="mt-0.5 text-slate-200">
            {dock.style} · {dock.position}
          </p>
        </div>
        <div>
          <p className="text-slate-500">TOP BAR</p>
          <p className="mt-0.5 text-slate-200">
            py:{topBar.paddingY}px · blur:{topBar.blurPx}px
          </p>
        </div>
      </div>
    </div>
  );
};
