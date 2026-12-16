'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Save,
  Trash2,
  Check,
  UploadCloud,
  RefreshCw,
  Palette,
  Monitor,
  Terminal,
  Eye,
  LayoutGrid,
  PanelTop,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  DockLayoutMode,
  DockPosition,
  DockWidthMode,
  SiteConfig,
} from '../../types';
import {
  DEFAULT_DOCK_CONFIG,
  DEFAULT_TOPBAR_CONFIG,
  DOCK_STYLE_PRESETS,
  THEME_PRESETS,
} from '../../data/defaultSeed';
import { api, ApiError } from '../../services/api';
import { uploadMediaFile } from '../../services/cloudinary';
import {
  ACCEPT_ALL_MEDIA_FILES,
  isGifMediaUrl,
  isVideoMediaUrl,
  validateMediaFile,
} from '../../utils/mediaValidation';
import {
  AVAILABLE_ICON_NAMES,
  Button,
  Card,
  ErrorMessage,
  Input,
  MediaUploader,
  Select,
  SuccessMessage,
  Toggle,
} from '../ui';
import { WallpaperThumbnail } from '../ui/WallpaperThumbnail';
import { DesktopLivePreview } from './DesktopLivePreview';

function formatWallpaperSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb >= 10 ? mb.toFixed(0) : mb.toFixed(1)} MB`;
}

type AppearanceSectionKey =
  | 'backgrounds'
  | 'dock'
  | 'topBar'
  | 'terminal'
  | 'visibility'
  | 'prompt';

const APPEARANCE_SECTIONS: Array<{
  key: AppearanceSectionKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'backgrounds', label: 'Backgrounds', icon: Monitor },
  { key: 'dock', label: 'Dock', icon: LayoutGrid },
  { key: 'topBar', label: 'Top Bar', icon: PanelTop },
  { key: 'terminal', label: 'Terminal Window', icon: Palette },
  { key: 'visibility', label: 'Section Visibility', icon: Eye },
  { key: 'prompt', label: 'Prompt Settings', icon: Terminal },
];

export const AppearanceManager: React.FC = () => {
  const { data, syncConfigFromAdmin, reloadPortfolio } = usePortfolio();
  const [activeSection, setActiveSection] = useState<AppearanceSectionKey>('backgrounds');

  const [form, setForm] = useState<SiteConfig>(() => ({
    ...data.config,
    dock: { ...DEFAULT_DOCK_CONFIG, ...(data.config.dock || {}) },
    topBar: { ...DEFAULT_TOPBAR_CONFIG, ...(data.config.topBar || {}) },
  }));

  useEffect(() => {
    void reloadPortfolio();
  }, [reloadPortfolio]);

  const [newWpName, setNewWpName] = useState('');
  const [wpFilter, setWpFilter] = useState<'all' | 'image' | 'video'>('all');
  const [visibleWpCount, setVisibleWpCount] = useState(9);
  const [isUploadingWp, setIsUploadingWp] = useState(false);
  const [isSyncingWp, setIsSyncingWp] = useState(false);
  const [deletingWpId, setDeletingWpId] = useState<string | null>(null);
  const [wpProgress, setWpProgress] = useState(0);
  const skipNextConfigSyncRef = useRef(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (skipNextConfigSyncRef.current) {
      skipNextConfigSyncRef.current = false;
      return;
    }
    setForm({
      ...data.config,
      dock: { ...DEFAULT_DOCK_CONFIG, ...(data.config.dock || {}) },
      topBar: { ...DEFAULT_TOPBAR_CONFIG, ...(data.config.topBar || {}) },
    });
  }, [data.config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setSuccess(null);
    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const res = await api.put<{ success: boolean; data: SiteConfig }>('/config', form);
      syncConfigFromAdmin(res.data);
      setSuccess(
        'Theme, Dock, Top Bar, identity, visibility & wallpaper settings saved (synced to DB & localStorage).'
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fieldErrors) {
          setFieldErrors(err.fieldErrors);
          const errorKeys = Object.keys(err.fieldErrors);
          if (
            errorKeys.some((k) =>
              ['logoText', 'workspaceLabel', 'username', 'hostname', 'logoIcon', 'logoImageUrl'].includes(k)
            )
          ) {
            setActiveSection('prompt');
          }
        }
      } else {
        setError(err instanceof Error ? err.message : 'Failed to save configuration.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadWallpaper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || isUploadingWp || isSubmitting || isSyncingWp) return;
    setError(null);
    setSuccess(null);

    const validationError = validateMediaFile(file, 'both');
    if (validationError) {
      setError(validationError);
      e.target.value = '';
      return;
    }

    setIsUploadingWp(true);
    setWpProgress(10);
    try {
      const uploaded = await uploadMediaFile(
        file,
        'terminal-portfolio/wallpapers',
        (pct) => setWpProgress(pct),
        'both'
      );
      const id = `custom-${Date.now()}`;
      const label =
        newWpName.trim().slice(0, 60) ||
        file.name.replace(/\.[^.]+$/, '').slice(0, 40) ||
        'Custom Wallpaper';
      const mediaType: 'image' | 'video' =
        uploaded.resourceType === 'video' || isVideoMediaUrl(uploaded.url) ? 'video' : 'image';

      // Persist immediately to MongoDB so refreshing/restarting never loses uploaded wallpapers
      const savedRes = await api.post<{ success: boolean; message: string; data: SiteConfig }>(
        '/config/wallpapers',
        {
          id,
          name: label,
          url: uploaded.url,
          publicId: uploaded.publicId,
          mediaType,
          sizeBytes: file.size,
          setActive: true,
        }
      );

      setForm((prev) => ({
        ...prev,
        activeWallpaperId: savedRes.data.activeWallpaperId,
        wallpapers: savedRes.data.wallpapers,
      }));
      skipNextConfigSyncRef.current = true;
      syncConfigFromAdmin(savedRes.data);
      setNewWpName('');
      setSuccess(`Uploaded and saved "${label}" to your wallpaper library!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Wallpaper upload failed.');
    } finally {
      setIsUploadingWp(false);
      e.target.value = '';
    }
  };

  const handleDeleteWallpaper = async (wpId: string, wpName: string) => {
    if (deletingWpId || isSubmitting || isUploadingWp) return;
    setError(null);
    setSuccess(null);
    setDeletingWpId(wpId);
    try {
      const res = await api.delete<{ success: boolean; message: string; data: SiteConfig }>(
        `/config/wallpapers/${encodeURIComponent(wpId)}`
      );
      setForm((prev) => ({
        ...prev,
        activeWallpaperId: res.data.activeWallpaperId,
        wallpapers: res.data.wallpapers,
      }));
      skipNextConfigSyncRef.current = true;
      syncConfigFromAdmin(res.data);
      setSuccess(`Deleted wallpaper "${wpName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete wallpaper.');
    } finally {
      setDeletingWpId(null);
    }
  };

  const handleSyncWallpapers = async () => {
    if (isSyncingWp || isUploadingWp || isSubmitting) return;
    setError(null);
    setSuccess(null);
    setIsSyncingWp(true);
    try {
      const res = await api.post<{
        success: boolean;
        restoredCount: number;
        message: string;
        data: SiteConfig;
      }>('/config/wallpapers/sync', {});
      setForm((prev) => ({
        ...prev,
        wallpapers: res.data.wallpapers,
      }));
      skipNextConfigSyncRef.current = true;
      syncConfigFromAdmin(res.data);
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sync wallpapers from Cloudinary.');
    } finally {
      setIsSyncingWp(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6" noValidate>
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Theme, Dock, Top Bar &amp; Wallpapers</h1>
          <p className="text-sm text-slate-400">
            Customize every desktop layer and inspect changes live in the sticky preview panel.
          </p>
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={isSubmitting}
          loadingText="Saving Config..."
          leftIcon={<Save className="h-4 w-4" />}
        >
          Save All Settings
        </Button>
      </div>

      <ErrorMessage message={error} fieldErrors={fieldErrors} onClose={() => setError(null)} />
      <SuccessMessage message={success} onClose={() => setSuccess(null)} />

      {/* Full-Width Vertical Flex Layout: 1. Section Filter -> 2. Active Section -> 3. Sticky Bottom Preview */}
      <div className="flex flex-col gap-5">
        {/* 1. Section Filter Bar */}
        <Card variant="admin" padding="sm" className="w-full">
          <div
            role="tablist"
            aria-label="Appearance editor sections"
            className="flex flex-wrap items-center gap-2"
          >
            {APPEARANCE_SECTIONS.map(({ key, label, icon: Icon }) => {
              const isSelected = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveSection(key)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    isSelected
                      ? 'border-sky-400 bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* 3. Selected Section Controls (only the active section is rendered) */}
        <div className="flex flex-col gap-5">
          {/* 1. Desktop Background Manager */}
          {activeSection === 'backgrounds' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
                <Monitor className="h-4 w-4" />
                Desktop Background Manager
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Wallpaper label..."
                  value={newWpName}
                  disabled={isUploadingWp || isSubmitting || isSyncingWp}
                  onChange={(e) => setNewWpName(e.target.value)}
                  className="w-36 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500"
                />
                <label
                  aria-disabled={isUploadingWp || isSubmitting || isSyncingWp}
                  className={`relative inline-flex items-center gap-1.5 overflow-hidden rounded-lg border px-3 py-1.5 text-xs font-semibold transition select-none ${
                    isUploadingWp || isSubmitting || isSyncingWp
                      ? 'pointer-events-none cursor-not-allowed border-sky-400/50 bg-sky-500/10 text-sky-200'
                      : 'cursor-pointer border-sky-400/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  }`}
                >
                  {isUploadingWp && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 transition-[width] duration-200 ease-out"
                      style={{
                        width: `${Math.max(4, Math.min(100, wpProgress))}%`,
                        backgroundColor: 'color-mix(in srgb, var(--admin-primary, #38bdf8) 45%, transparent)',
                      }}
                    />
                  )}
                  <UploadCloud className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10 font-mono">
                    {isUploadingWp ? `Uploading ${wpProgress}%` : 'Upload BG'}
                  </span>
                  <input
                    type="file"
                    accept={ACCEPT_ALL_MEDIA_FILES}
                    disabled={isUploadingWp || isSubmitting || isSyncingWp}
                    onChange={handleUploadWallpaper}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  title="Recover previously uploaded wallpapers from Cloudinary"
                  disabled={isSyncingWp || isUploadingWp || isSubmitting}
                  onClick={handleSyncWallpapers}
                  className="btn-secondary inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isSyncingWp ? 'animate-spin' : ''}`} />
                  <span>{isSyncingWp ? 'Syncing...' : 'Sync'}</span>
                </button>
              </div>
            </div>

            {/* Media Filter Bar (All / Images / Videos) */}
            {(() => {
              const videoCount = form.wallpapers.filter((w) =>
                isVideoMediaUrl(w.url, w.mediaType)
              ).length;
              const imageCount = form.wallpapers.length - videoCount;
              const filteredWallpapers = form.wallpapers.filter((w) => {
                const isVid = isVideoMediaUrl(w.url, w.mediaType);
                if (wpFilter === 'video') return isVid;
                if (wpFilter === 'image') return !isVid;
                return true;
              });
              const displayedWallpapers = filteredWallpapers.slice(0, visibleWpCount);
              const remainingCount = filteredWallpapers.length - displayedWallpapers.length;

              return (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-1 text-[11px]">
                      {(
                        [
                          ['all', `All (${form.wallpapers.length})`],
                          ['image', `Images (${imageCount})`],
                          ['video', `Videos (${videoCount})`],
                        ] as const
                      ).map(([filterKey, label]) => (
                        <button
                          key={filterKey}
                          type="button"
                          onClick={() => {
                            setWpFilter(filterKey);
                            setVisibleWpCount(9);
                          }}
                          className={`rounded-md px-2.5 py-1 font-medium transition ${
                            wpFilter === filterKey
                              ? 'bg-sky-500/20 text-sky-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      Hover videos to preview · Showing {displayedWallpapers.length} of{' '}
                      {filteredWallpapers.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {displayedWallpapers.map((wp) => {
                      const isActive = wp.id === form.activeWallpaperId;
                      const isVideo = isVideoMediaUrl(wp.url, wp.mediaType);
                      const isGif = isGifMediaUrl(wp.url);
                      const sizeLabel = !wp.isPreset ? formatWallpaperSize(wp.sizeBytes) : '';
                      return (
                        <div
                          key={wp.id}
                          onClick={() =>
                            !isSubmitting && setForm((p) => ({ ...p, activeWallpaperId: wp.id }))
                          }
                          style={{ contentVisibility: 'auto', containIntrinsicSize: '160px 96px' }}
                          className={`group relative cursor-pointer overflow-hidden rounded-xl border transition ${
                            isActive
                              ? 'border-sky-400 ring-2 ring-sky-400/40'
                              : 'border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <WallpaperThumbnail
                            url={wp.url}
                            name={wp.name}
                            mediaType={wp.mediaType}
                            heightClass="h-24"
                          />
                          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/15 to-transparent" />
                          {(isVideo || isGif) && (
                            <span className="pointer-events-none absolute top-1.5 left-1.5 rounded bg-sky-500/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-950">
                              {isVideo ? 'VIDEO' : 'GIF'}
                            </span>
                          )}
                          <div className="pointer-events-none absolute right-2 bottom-1.5 left-2 flex items-center justify-between gap-1.5">
                            <span
                              className="min-w-0 flex-1 truncate text-[11px] font-medium"
                              style={{
                                color: '#ffffff',
                                textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                              }}
                            >
                              {wp.name}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {sizeLabel && (
                                <span
                                  className="rounded bg-black/65 px-1.5 py-0.5 font-mono text-[9px] font-semibold backdrop-blur-sm"
                                  style={{ color: '#e2e8f0' }}
                                >
                                  {sizeLabel}
                                </span>
                              )}
                              {isActive && (
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-500 text-slate-950">
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                </span>
                              )}
                            </div>
                          </div>

                          {!wp.isPreset && (
                            <button
                              type="button"
                              title="Delete custom wallpaper"
                              disabled={isSubmitting || Boolean(deletingWpId) || isUploadingWp}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteWallpaper(wp.id, wp.name);
                              }}
                              className="absolute top-1.5 right-1.5 rounded-md bg-slate-950/80 p-1 text-rose-300 opacity-0 transition group-hover:opacity-100 hover:bg-rose-500 hover:text-white disabled:opacity-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {remainingCount > 0 && (
                    <div className="flex items-center justify-center gap-2 pt-1">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setVisibleWpCount((c) => c + 9)}
                      >
                        Load More ({Math.min(9, remainingCount)} of {remainingCount} remaining)
                      </Button>
                      {remainingCount > 9 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setVisibleWpCount(filteredWallpapers.length)}
                        >
                          Show All
                        </Button>
                      )}
                    </div>
                  )}
                </>
              );
            })()}
          </Card>
          )}

          {/* 2. Dock Style & Position Section */}
          {activeSection === 'dock' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <LayoutGrid className="h-4 w-4" />
              Dock Style, Position &amp; Layout
            </div>

            {/* OS Dock Style Presets */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-300">
                Dock OS Style Preset
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {DOCK_STYLE_PRESETS.map((preset) => {
                  const selected = form.dock.style === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          dock: { ...p.dock, ...preset.defaults },
                        }))
                      }
                      className={`rounded-xl border p-2.5 text-left transition ${
                        selected
                          ? 'border-sky-400 bg-sky-500/15 text-white ring-1 ring-sky-400/40'
                          : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <p className="text-xs font-semibold">{preset.name}</p>
                      <p className="mt-0.5 text-[10px] leading-snug text-slate-400">
                        {preset.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dock Position + Width Mode + Layout Mode */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">Position</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['bottom', 'top', 'left', 'right'] as DockPosition[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, dock: { ...p.dock, position: pos } }))
                      }
                      className={`rounded-lg border py-1.5 text-xs font-medium capitalize transition ${
                        form.dock.position === pos
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">Dock Width</span>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['fit', 'Fit Content'],
                      ['full', 'Full Screen'],
                    ] as [DockWidthMode, string][]
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, dock: { ...p.dock, widthMode: mode } }))
                      }
                      className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                        form.dock.widthMode === mode
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-300">Placement Mode</span>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      ['floating', 'Floating'],
                      ['fixed', 'Fixed Edge'],
                    ] as [DockLayoutMode, string][]
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, dock: { ...p.dock, layoutMode: mode } }))
                      }
                      className={`rounded-lg border py-1.5 text-xs font-medium transition ${
                        form.dock.layoutMode === mode
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Dock Theme / Color / Opacity / Blur / Corner Radius */}
            <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4 sm:grid-cols-2">
              <label className="space-y-1.5 text-xs text-slate-300">
                <span>Dock Background Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.dock.bgColor}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        dock: { ...p.dock, bgColor: e.target.value },
                      }))
                    }
                    className="h-9 w-12 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[11px] text-slate-400">
                    {form.dock.bgColor}
                  </span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        dock: { ...p.dock, bgColor: p.theme.bgColor },
                      }))
                    }
                    className="ml-auto rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-400"
                  >
                    Match Terminal
                  </button>
                </div>
              </label>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                  <span>Dock Corner Radius</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, dock: { ...p.dock, borderRadius: 0 } }))
                      }
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        form.dock.borderRadius === 0
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Sharp
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, dock: { ...p.dock, borderRadius: 20 } }))
                      }
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        form.dock.borderRadius === 20
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Round
                    </button>
                    <span className="font-mono text-sky-400">{form.dock.borderRadius}px</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  step={2}
                  disabled={isSubmitting}
                  value={form.dock.borderRadius}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      dock: { ...p.dock, borderRadius: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Dock Opacity</span>
                  <span className="font-mono text-sky-400">
                    {Math.round(form.dock.bgOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.02}
                  disabled={isSubmitting}
                  value={form.dock.bgOpacity}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      dock: { ...p.dock, bgOpacity: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Dock Backdrop Blur</span>
                  <span className="font-mono text-sky-400">{form.dock.blurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  disabled={isSubmitting}
                  value={form.dock.blurPx}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      dock: { ...p.dock, blurPx: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>

            <Toggle
              label="Show Section Text Labels in Dock"
              description="Displays text labels beside icons when horizontal"
              checked={form.dock.showLabels}
              disabled={isSubmitting}
              onChange={(val) =>
                setForm((p) => ({ ...p, dock: { ...p.dock, showLabels: val } }))
              }
            />
          </Card>
          )}

          {/* 3. Top Bar Style & System Widgets */}
          {activeSection === 'topBar' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <PanelTop className="h-4 w-4" />
              Top Bar Style &amp; System Status Widgets
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Top Bar BG</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.topBar.bgColor}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        topBar: { ...p.topBar, bgColor: e.target.value },
                      }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-slate-400">
                    {form.topBar.bgColor}
                  </span>
                </div>
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Text Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.topBar.textColor}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        topBar: { ...p.topBar, textColor: e.target.value },
                      }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-slate-400">
                    {form.topBar.textColor}
                  </span>
                </div>
              </label>

              <div className="flex items-end">
                <Toggle
                  label="Floating Bar"
                  checked={form.topBar.floating}
                  disabled={isSubmitting}
                  onChange={(val) =>
                    setForm((p) => ({
                      ...p,
                      topBar: {
                        ...p.topBar,
                        floating: val,
                        borderRadius: val && p.topBar.borderRadius === 0 ? 12 : p.topBar.borderRadius,
                      },
                    }))
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Top Bar Opacity</span>
                  <span className="font-mono text-sky-400">
                    {Math.round(form.topBar.bgOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={1}
                  step={0.02}
                  disabled={isSubmitting}
                  value={form.topBar.bgOpacity}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      topBar: { ...p.topBar, bgOpacity: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Top Bar Blur</span>
                  <span className="font-mono text-sky-400">{form.topBar.blurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  disabled={isSubmitting}
                  value={form.topBar.blurPx}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      topBar: { ...p.topBar, blurPx: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Corner Radius</span>
                  <span className="font-mono text-sky-400">
                    {form.topBar.borderRadius === 0 ? 'Sharp (0px)' : `${form.topBar.borderRadius}px`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={2}
                  disabled={isSubmitting}
                  value={form.topBar.borderRadius}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      topBar: { ...p.topBar, borderRadius: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Padding Top &amp; Bottom</span>
                  <span className="font-mono text-sky-400">{form.topBar.paddingY}px</span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={20}
                  step={1}
                  disabled={isSubmitting}
                  value={form.topBar.paddingY}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      topBar: { ...p.topBar, paddingY: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-800 pt-4">
              <Input
                label="Location Label (next to Timezone)"
                placeholder="San Francisco"
                value={form.topBar.locationLabel}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    topBar: { ...p.topBar, locationLabel: e.target.value },
                  }))
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Toggle
                label="Battery Percentage"
                checked={form.topBar.showBattery}
                disabled={isSubmitting}
                onChange={(val) =>
                  setForm((p) => ({ ...p, topBar: { ...p.topBar, showBattery: val } }))
                }
              />
              <Toggle
                label="Wi-Fi Status"
                checked={form.topBar.showWifi}
                disabled={isSubmitting}
                onChange={(val) =>
                  setForm((p) => ({ ...p, topBar: { ...p.topBar, showWifi: val } }))
                }
              />
              <Toggle
                label="Date & Time"
                checked={form.topBar.showDateTime}
                disabled={isSubmitting}
                onChange={(val) =>
                  setForm((p) => ({ ...p, topBar: { ...p.topBar, showDateTime: val } }))
                }
              />
              <Toggle
                label="Location & Timezone"
                checked={form.topBar.showTimezone}
                disabled={isSubmitting}
                onChange={(val) =>
                  setForm((p) => ({ ...p, topBar: { ...p.topBar, showTimezone: val } }))
                }
              />
            </div>
          </Card>
          )}

          {/* 4. Terminal Theme Controls */}
          {activeSection === 'terminal' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Palette className="h-4 w-4" />
              Terminal Window &amp; Theme Customization
            </div>

            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setForm((p) => ({ ...p, theme: { ...preset.theme } }))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-sky-400"
                >
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: preset.theme.accentColor }}
                  />
                  {preset.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 text-xs text-slate-300">
                <span>Background</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.theme.bgColor}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, theme: { ...p.theme, bgColor: e.target.value } }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-slate-400">
                    {form.theme.bgColor}
                  </span>
                </div>
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Accent</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.theme.accentColor}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        theme: { ...p.theme, accentColor: e.target.value },
                      }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-slate-400">
                    {form.theme.accentColor}
                  </span>
                </div>
              </label>

              <label className="space-y-1 text-xs text-slate-300">
                <span>Text</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={isSubmitting}
                    value={form.theme.textColor}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        theme: { ...p.theme, textColor: e.target.value },
                      }))
                    }
                    className="h-9 w-11 cursor-pointer rounded border border-slate-700 bg-transparent"
                  />
                  <span className="font-mono text-[10px] text-slate-400">
                    {form.theme.textColor}
                  </span>
                </div>
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Background Opacity</span>
                  <span className="font-mono text-sky-400">
                    {Math.round(form.theme.bgOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.4}
                  max={1}
                  step={0.02}
                  disabled={isSubmitting}
                  value={form.theme.bgOpacity}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      theme: { ...p.theme, bgOpacity: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-300">
                  <span>Backdrop Blur Intensity</span>
                  <span className="font-mono text-sky-400">{form.theme.blurPx}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  step={1}
                  disabled={isSubmitting}
                  value={form.theme.blurPx}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      theme: { ...p.theme, blurPx: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                  <span>Corner Radius</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, theme: { ...p.theme, borderRadius: 0 } }))
                      }
                      className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                        form.theme.borderRadius === 0
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Sharp (0px)
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setForm((p) => ({ ...p, theme: { ...p.theme, borderRadius: 16 } }))
                      }
                      className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                        form.theme.borderRadius === 16
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      Rounded (16px)
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={32}
                  step={2}
                  disabled={isSubmitting}
                  value={form.theme.borderRadius}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      theme: { ...p.theme, borderRadius: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-sky-400"
                />
              </div>
            </div>
          </Card>
          )}

          {/* 5. Identity & Prompt Settings */}
          {activeSection === 'prompt' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Terminal className="h-4 w-4" />
              Identity &amp; Prompt Settings
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Top-Left Logo Text"
                required
                value={form.logoText}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.logoText}
                onChange={(e) => setForm((p) => ({ ...p, logoText: e.target.value }))}
              />
              <Select
                label="Top-Left Logo Icon"
                value={form.logoIcon}
                disabled={isSubmitting}
                onChange={(e) => setForm((p) => ({ ...p, logoIcon: e.target.value }))}
                options={AVAILABLE_ICON_NAMES.map((n) => ({ label: n, value: n }))}
              />
            </div>

            <MediaUploader
              label="Custom Top-Left Logo Image (Overrides Icon)"
              value={form.logoImageUrl}
              disabled={isSubmitting}
              folder="terminal-portfolio/branding"
              onChange={(url) => setForm((p) => ({ ...p, logoImageUrl: url }))}
            />

            <Input
              label="Workspace Header Label"
              required
              value={form.workspaceLabel}
              readOnly={isSubmitting}
              disabled={isSubmitting}
              error={fieldErrors.workspaceLabel}
              onChange={(e) => setForm((p) => ({ ...p, workspaceLabel: e.target.value }))}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Terminal Username"
                required
                value={form.username}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.username}
                onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
              />
              <Input
                label="Terminal Hostname"
                required
                value={form.hostname}
                readOnly={isSubmitting}
                disabled={isSubmitting}
                error={fieldErrors.hostname}
                onChange={(e) => setForm((p) => ({ ...p, hostname: e.target.value }))}
              />
            </div>
          </Card>
          )}

          {/* 6. Section Visibility Toggles */}
          {activeSection === 'visibility' && (
          <Card variant="admin" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-sky-400">
              <Eye className="h-4 w-4" />
              Section Visibility Toggles
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  ['experience', 'Experience', 'Show experience.log'],
                  ['projects', 'Projects', 'Show ./projects'],
                  ['skills', 'Skills', 'Show skills.json'],
                  ['education', 'Education', 'Show credentials.txt'],
                  ['testimonials', 'Testimonials', 'Show testimonials.md'],
                  ['quote', 'Freelance', 'Show ./freelance estimator & tracker'],
                  ['contact', 'Contact', 'Show ./send-message.sh'],
                ] as const
              ).map(([key, label, desc]) => (
                <Toggle
                  key={key}
                  label={label}
                  description={desc}
                  checked={form.visibleSections[key]}
                  disabled={isSubmitting}
                  onChange={(val) =>
                    setForm((p) => ({
                      ...p,
                      visibleSections: { ...p.visibleSections, [key]: val },
                    }))
                  }
                />
              ))}
            </div>
          </Card>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              loadingText="Saving Config..."
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save All Settings
            </Button>
          </div>
        </div>

        {/* 3. Full-Width Sticky Bottom Live Desktop Preview */}
        <div
          className="sticky -bottom-4 z-20 w-full pt-2 pb-1 sm:-bottom-6 lg:-bottom-8"
          style={{ backgroundColor: 'var(--admin-bg)' }}
        >
          <Card
            variant="admin"
            padding="none"
            className="h-[380px] w-full overflow-hidden sm:h-[460px] lg:h-[540px]"
          >
            <DesktopLivePreview config={form} />
          </Card>
        </div>
      </div>
    </form>
  );
};
