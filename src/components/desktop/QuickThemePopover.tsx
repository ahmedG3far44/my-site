'use client';

import React, { useState } from 'react';
import { Palette, RotateCcw, X, Image as ImageIcon, LayoutGrid, Check } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { DOCK_STYLE_PRESETS, THEME_PRESETS } from '../../data/defaultSeed';
import { isVideoMediaUrl } from '../../utils/mediaValidation';
import { hexToRgbString } from '../../services/themeStorage';
import { DockPosition } from '../../types';

interface QuickThemePopoverProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickThemePopover: React.FC<QuickThemePopoverProps> = ({ isOpen, onClose }) => {
  const {
    data,
    activeTheme,
    activeDock,
    activeWallpaperId,
    isSyncingAppearance,
    appearanceSyncError,
    updateLocalTheme,
    updateLocalDock,
    setLocalWallpaper,
    resetLocalTheme,
  } = usePortfolio();

  const [tab, setTab] = useState<'theme' | 'dock' | 'wallpaper'>('theme');

  if (!isOpen) return null;

  return (
    <div
      className="terminal-surface fixed top-14 right-3 z-40 w-80 max-w-[calc(100vw-1.5rem)] p-4 transition-all duration-200"
      style={{
        backgroundColor: `rgba(${hexToRgbString(activeTheme.bgColor)}, ${activeTheme.bgOpacity})`,
        backdropFilter: `blur(${activeTheme.blurPx}px)`,
        WebkitBackdropFilter: `blur(${activeTheme.blurPx}px)`,
        borderRadius: `${activeTheme.borderRadius}px`,
        color: activeTheme.textColor,
      }}
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Palette className="h-4 w-4 terminal-accent-text" />
          <span>Desktop Personalizer</span>
          <span
            className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
              appearanceSyncError
                ? 'bg-rose-500/20 text-rose-300'
                : 'bg-white/10 opacity-80'
            }`}
            title={appearanceSyncError || 'Synced with /admin/appearance'}
          >
            {isSyncingAppearance ? 'syncing...' : appearanceSyncError ? 'error' : 'synced'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Reset theme, dock & wallpaper to defaults"
            onClick={resetLocalTheme}
            className="rounded-md p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme switcher"
            className="rounded-md p-1 opacity-70 transition hover:bg-white/10 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.05] p-1 text-[11px]">
        <button
          type="button"
          onClick={() => setTab('theme')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
            tab === 'theme'
              ? 'terminal-accent-bg text-slate-950'
              : 'opacity-75 hover:bg-white/[0.06] hover:opacity-100'
          }`}
        >
          <Palette className="h-3 w-3" />
          Theme
        </button>
        <button
          type="button"
          onClick={() => setTab('dock')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
            tab === 'dock'
              ? 'terminal-accent-bg text-slate-950'
              : 'opacity-75 hover:bg-white/[0.06] hover:opacity-100'
          }`}
        >
          <LayoutGrid className="h-3 w-3" />
          Dock
        </button>
        <button
          type="button"
          onClick={() => setTab('wallpaper')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-semibold transition ${
            tab === 'wallpaper'
              ? 'terminal-accent-bg text-slate-950'
              : 'opacity-75 hover:bg-white/[0.06] hover:opacity-100'
          }`}
        >
          <ImageIcon className="h-3 w-3" />
          BG
        </button>
      </div>

      {/* Tab 1: Terminal Theme */}
      {tab === 'theme' && (
        <div className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => updateLocalTheme(preset.theme)}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-left text-xs transition hover:border-white/25 hover:bg-white/10"
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                  style={{ backgroundColor: preset.theme.accentColor }}
                />
                <span className="truncate">{preset.name}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1 text-[11px] opacity-75">
              <span>Background</span>
              <input
                type="color"
                value={activeTheme.bgColor}
                onChange={(e) => updateLocalTheme({ bgColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent"
              />
            </label>
            <label className="space-y-1 text-[11px] opacity-75">
              <span>Accent</span>
              <input
                type="color"
                value={activeTheme.accentColor}
                onChange={(e) => updateLocalTheme({ accentColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent"
              />
            </label>
            <label className="space-y-1 text-[11px] opacity-75">
              <span>Text</span>
              <input
                type="color"
                value={activeTheme.textColor}
                onChange={(e) => updateLocalTheme({ textColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent"
              />
            </label>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="opacity-70">Opacity</span>
                <span className="font-mono font-medium">
                  {Math.round(activeTheme.bgOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1}
                step={0.02}
                value={activeTheme.bgOpacity}
                onChange={(e) => updateLocalTheme({ bgOpacity: Number(e.target.value) })}
                style={{ accentColor: activeTheme.accentColor }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="opacity-70">Backdrop Blur</span>
                <span className="font-mono font-medium">{activeTheme.blurPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={activeTheme.blurPx}
                onChange={(e) => updateLocalTheme({ blurPx: Number(e.target.value) })}
                style={{ accentColor: activeTheme.accentColor }}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px]">
                <span className="opacity-70">Corner Radius</span>
                <span className="font-mono font-medium">{activeTheme.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                step={2}
                value={activeTheme.borderRadius}
                onChange={(e) => updateLocalTheme({ borderRadius: Number(e.target.value) })}
                style={{ accentColor: activeTheme.accentColor }}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Dock Style & Position */}
      {tab === 'dock' && (
        <div className="mt-3 space-y-3 text-xs">
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] tracking-wider uppercase opacity-65">OS Style</p>
            <div className="grid grid-cols-2 gap-1.5">
              {DOCK_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateLocalDock(preset.defaults)}
                  className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                    activeDock.style === preset.id
                      ? 'terminal-accent-soft font-semibold'
                      : 'border-white/10 bg-white/[0.04] opacity-80 hover:bg-white/10 hover:opacity-100'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] tracking-wider uppercase opacity-65">Position</p>
            <div className="grid grid-cols-4 gap-1">
              {(['bottom', 'top', 'left', 'right'] as DockPosition[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateLocalDock({ position: pos })}
                  className={`rounded-lg border py-1.5 capitalize transition ${
                    activeDock.position === pos
                      ? 'terminal-accent-soft font-semibold'
                      : 'border-white/10 bg-white/[0.04] opacity-80 hover:bg-white/10 hover:opacity-100'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                updateLocalDock({
                  widthMode: activeDock.widthMode === 'fit' ? 'full' : 'fit',
                })
              }
              className="rounded-lg border border-white/10 bg-white/[0.05] py-1.5 transition hover:bg-white/10"
            >
              Width: <strong className="terminal-accent-text">{activeDock.widthMode}</strong>
            </button>
            <button
              type="button"
              onClick={() =>
                updateLocalDock({
                  layoutMode: activeDock.layoutMode === 'floating' ? 'fixed' : 'floating',
                })
              }
              className="rounded-lg border border-white/10 bg-white/[0.05] py-1.5 transition hover:bg-white/10"
            >
              Mode: <strong className="terminal-accent-text">{activeDock.layoutMode}</strong>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Wallpaper */}
      {tab === 'wallpaper' && (
        <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 terminal-scroll">
          <div className="grid grid-cols-2 gap-2">
            {data.config.wallpapers.map((wp, idx) => {
              const isVideo = isVideoMediaUrl(wp.url, wp.mediaType);
              const isActiveWp = wp.id === activeWallpaperId;
              return (
                <button
                  key={`${wp.id}-${idx}`}
                  type="button"
                  onClick={() => setLocalWallpaper(wp.id)}
                  style={
                    isActiveWp
                      ? {
                          borderColor: activeTheme.accentColor,
                          boxShadow: `0 0 0 2px color-mix(in srgb, ${activeTheme.accentColor} 40%, transparent)`,
                        }
                      : undefined
                  }
                  className={`group relative h-20 overflow-hidden rounded-xl border transition ${
                    isActiveWp ? '' : 'border-white/10 opacity-75 hover:opacity-100'
                  }`}
                >
                  {isVideo ? (
                    <video
                      src={wp.url}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img src={wp.url} alt={wp.name} className="h-full w-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  {isActiveWp && (
                    <span className="terminal-accent-bg absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-slate-950 shadow">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                  <span className="absolute right-2 bottom-1.5 left-2 truncate text-left text-[11px] font-medium text-white">
                    {wp.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
