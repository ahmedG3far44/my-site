import React, { useState } from 'react';
import { Palette, RotateCcw, X, Image as ImageIcon, LayoutGrid } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { DOCK_STYLE_PRESETS, THEME_PRESETS } from '../../data/defaultSeed';
import { isVideoMediaUrl } from '../../utils/mediaValidation';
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
    updateLocalTheme,
    updateLocalDock,
    setLocalWallpaper,
    resetLocalTheme,
  } = usePortfolio();

  const [tab, setTab] = useState<'theme' | 'dock' | 'wallpaper'>('theme');

  if (!isOpen) return null;

  return (
    <div className="fixed top-14 right-3 z-40 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-white/15 bg-slate-950/92 p-4 text-slate-100 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <Palette className="h-4 w-4 text-sky-400" />
          <span>Desktop Personalizer</span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            saved
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Reset local overrides"
            onClick={resetLocalTheme}
            className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close theme switcher"
            className="rounded-md p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-white/[0.05] p-1 text-[11px]">
        <button
          type="button"
          onClick={() => setTab('theme')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition ${
            tab === 'theme' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Palette className="h-3 w-3" />
          Theme
        </button>
        <button
          type="button"
          onClick={() => setTab('dock')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition ${
            tab === 'dock' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          <LayoutGrid className="h-3 w-3" />
          Dock
        </button>
        <button
          type="button"
          onClick={() => setTab('wallpaper')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium transition ${
            tab === 'wallpaper' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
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
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>Background</span>
              <input
                type="color"
                value={activeTheme.bgColor}
                onChange={(e) => updateLocalTheme({ bgColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent"
              />
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
              <span>Accent</span>
              <input
                type="color"
                value={activeTheme.accentColor}
                onChange={(e) => updateLocalTheme({ accentColor: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-md border border-white/15 bg-transparent"
              />
            </label>
            <label className="space-y-1 text-[11px] text-slate-400">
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
              <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>Opacity</span>
                <span className="font-mono text-slate-200">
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
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>Backdrop Blur</span>
                <span className="font-mono text-slate-200">{activeTheme.blurPx}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={36}
                step={1}
                value={activeTheme.blurPx}
                onChange={(e) => updateLocalTheme({ blurPx: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-[11px] text-slate-400">
                <span>Corner Radius</span>
                <span className="font-mono text-slate-200">{activeTheme.borderRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={28}
                step={2}
                value={activeTheme.borderRadius}
                onChange={(e) => updateLocalTheme({ borderRadius: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Dock Style & Position */}
      {tab === 'dock' && (
        <div className="mt-3 space-y-3 text-xs">
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
              OS Style
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {DOCK_STYLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateLocalDock(preset.defaults)}
                  className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                    activeDock.style === preset.id
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
              Position
            </p>
            <div className="grid grid-cols-4 gap-1">
              {(['bottom', 'top', 'left', 'right'] as DockPosition[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => updateLocalDock({ position: pos })}
                  className={`rounded-lg border py-1.5 capitalize transition ${
                    activeDock.position === pos
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10'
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
              className="rounded-lg border border-white/10 bg-white/[0.05] py-1.5 text-slate-200 hover:bg-white/10"
            >
              Width: <strong className="text-sky-300">{activeDock.widthMode}</strong>
            </button>
            <button
              type="button"
              onClick={() =>
                updateLocalDock({
                  layoutMode: activeDock.layoutMode === 'floating' ? 'fixed' : 'floating',
                })
              }
              className="rounded-lg border border-white/10 bg-white/[0.05] py-1.5 text-slate-200 hover:bg-white/10"
            >
              Mode: <strong className="text-sky-300">{activeDock.layoutMode}</strong>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Wallpaper */}
      {tab === 'wallpaper' && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {data.config.wallpapers.map((wp) => {
              const isVideo = isVideoMediaUrl(wp.url, wp.mediaType);
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => setLocalWallpaper(wp.id)}
                  className={`group relative h-20 overflow-hidden rounded-xl border transition ${
                    wp.id === activeWallpaperId
                      ? 'border-sky-400 ring-2 ring-sky-400/40'
                      : 'border-white/10 opacity-75 hover:opacity-100'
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
