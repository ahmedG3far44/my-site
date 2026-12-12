import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DockConfig, PortfolioBundle, SiteConfig, TerminalTheme, TopBarConfig } from '../types';
import {
  DEFAULT_DOCK_CONFIG,
  DEFAULT_PORTFOLIO_DATA,
  DEFAULT_SEO_CONFIG,
  DEFAULT_TOPBAR_CONFIG,
} from '../data/defaultSeed';
import { applySeoMetadata } from '../utils/seoMeta';
import { api } from '../services/api';
import {
  applyThemeCssVariables,
  clearLocalTerminalPrefs,
  loadLocalTerminalPrefs,
  saveLocalTerminalPrefs,
} from '../services/themeStorage';

interface PortfolioContextValue {
  data: PortfolioBundle;
  isLoading: boolean;
  error: string | null;
  activeTheme: TerminalTheme;
  activeDock: DockConfig;
  activeTopBar: TopBarConfig;
  activeWallpaperUrl: string;
  activeWallpaperMediaType: 'image' | 'video';
  activeWallpaperId: string;
  reloadPortfolio: () => Promise<void>;
  updateLocalTheme: (patch: Partial<TerminalTheme>) => void;
  updateLocalDock: (patch: Partial<DockConfig>) => void;
  updateLocalTopBar: (patch: Partial<TopBarConfig>) => void;
  setLocalWallpaper: (wallpaperId: string) => void;
  resetLocalTheme: () => void;
  syncConfigFromAdmin: (newConfig: SiteConfig) => void;
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null);

function normalizeConfig(raw?: Partial<SiteConfig>): SiteConfig {
  return {
    ...DEFAULT_PORTFOLIO_DATA.config,
    ...raw,
    visibleSections: {
      ...DEFAULT_PORTFOLIO_DATA.config.visibleSections,
      ...(raw?.visibleSections || {}),
    },
    theme: {
      ...DEFAULT_PORTFOLIO_DATA.config.theme,
      ...(raw?.theme || {}),
    },
    dock: {
      ...DEFAULT_DOCK_CONFIG,
      ...(raw?.dock || {}),
    },
    topBar: {
      ...DEFAULT_TOPBAR_CONFIG,
      ...(raw?.topBar || {}),
    },
    seo: {
      ...DEFAULT_SEO_CONFIG,
      ...(raw?.seo || {}),
      keywords: Array.isArray(raw?.seo?.keywords)
        ? raw.seo.keywords
        : DEFAULT_SEO_CONFIG.keywords,
    },
    wallpapers:
      raw?.wallpapers && raw.wallpapers.length > 0
        ? raw.wallpapers
        : DEFAULT_PORTFOLIO_DATA.config.wallpapers,
  };
}

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PortfolioBundle>(DEFAULT_PORTFOLIO_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [localThemeOverride, setLocalThemeOverride] = useState<TerminalTheme | null>(() => {
    return loadLocalTerminalPrefs().theme ?? null;
  });

  const [localDockOverride, setLocalDockOverride] = useState<DockConfig | null>(() => {
    return loadLocalTerminalPrefs().dock ?? null;
  });

  const [localTopBarOverride, setLocalTopBarOverride] = useState<TopBarConfig | null>(() => {
    return loadLocalTerminalPrefs().topBar ?? null;
  });

  const [localWallpaperOverride, setLocalWallpaperOverride] = useState<string | null>(() => {
    return loadLocalTerminalPrefs().activeWallpaperId ?? null;
  });

  const reloadPortfolio = useCallback(async () => {
    try {
      setError(null);
      const res = await api.get<{ success: boolean; data: Partial<PortfolioBundle> }>('/portfolio');
      if (res.success && res.data) {
        setData({
          config: normalizeConfig(res.data.config),
          about: {
            ...DEFAULT_PORTFOLIO_DATA.about,
            ...(res.data.about || {}),
            tools: Array.isArray(res.data.about?.tools)
              ? res.data.about.tools
              : DEFAULT_PORTFOLIO_DATA.about.tools,
            customTools: Array.isArray(res.data.about?.customTools)
              ? res.data.about.customTools
              : [],
          },
          experiences: res.data.experiences || [],
          projects: res.data.projects || [],
          skills: res.data.skills || [],
          education: res.data.education || [],
          testimonials: res.data.testimonials || [],
          contact: res.data.contact || DEFAULT_PORTFOLIO_DATA.contact,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load portfolio data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadPortfolio();
  }, [reloadPortfolio]);

  const activeTheme: TerminalTheme = useMemo(
    () => localThemeOverride || data.config.theme,
    [localThemeOverride, data.config.theme]
  );

  const activeDock: DockConfig = useMemo(
    () => ({ ...DEFAULT_DOCK_CONFIG, ...(localDockOverride || data.config.dock) }),
    [localDockOverride, data.config.dock]
  );

  const activeTopBar: TopBarConfig = useMemo(
    () => ({ ...DEFAULT_TOPBAR_CONFIG, ...(localTopBarOverride || data.config.topBar) }),
    [localTopBarOverride, data.config.topBar]
  );

  const activeWallpaperId = useMemo(() => {
    const candidate = localWallpaperOverride || data.config.activeWallpaperId;
    const exists = data.config.wallpapers.some((w) => w.id === candidate);
    return exists ? candidate : data.config.wallpapers[0]?.id || 'preset-aurora';
  }, [localWallpaperOverride, data.config.activeWallpaperId, data.config.wallpapers]);

  const activeWallpaper = useMemo(() => {
    return (
      data.config.wallpapers.find((w) => w.id === activeWallpaperId) ||
      data.config.wallpapers[0]
    );
  }, [activeWallpaperId, data.config.wallpapers]);

  const activeWallpaperUrl = activeWallpaper?.url || '';
  const activeWallpaperMediaType: 'image' | 'video' =
    activeWallpaper?.mediaType === 'video' ||
    /\.(mp4|webm)(\?.*)?$/i.test(activeWallpaperUrl) ||
    activeWallpaperUrl.includes('/video/upload/')
      ? 'video'
      : 'image';

  // Apply CSS variables whenever activeTheme changes
  useEffect(() => {
    applyThemeCssVariables(activeTheme);
  }, [activeTheme]);

  // Apply SEO meta tags, browser tab title & favicon whenever SEO config loads or changes
  useEffect(() => {
    applySeoMetadata(data.config.seo);
  }, [data.config.seo]);

  const updateLocalTheme = useCallback(
    (patch: Partial<TerminalTheme>) => {
      const next: TerminalTheme = { ...activeTheme, ...patch };
      setLocalThemeOverride(next);
      saveLocalTerminalPrefs({ theme: next });
    },
    [activeTheme]
  );

  const updateLocalDock = useCallback(
    (patch: Partial<DockConfig>) => {
      const next: DockConfig = { ...activeDock, ...patch };
      setLocalDockOverride(next);
      saveLocalTerminalPrefs({ dock: next });
    },
    [activeDock]
  );

  const updateLocalTopBar = useCallback(
    (patch: Partial<TopBarConfig>) => {
      const next: TopBarConfig = { ...activeTopBar, ...patch };
      setLocalTopBarOverride(next);
      saveLocalTerminalPrefs({ topBar: next });
    },
    [activeTopBar]
  );

  const setLocalWallpaper = useCallback((wallpaperId: string) => {
    setLocalWallpaperOverride(wallpaperId);
    saveLocalTerminalPrefs({ activeWallpaperId: wallpaperId });
  }, []);

  const resetLocalTheme = useCallback(() => {
    clearLocalTerminalPrefs();
    setLocalThemeOverride(null);
    setLocalDockOverride(null);
    setLocalTopBarOverride(null);
    setLocalWallpaperOverride(null);
  }, []);

  const syncConfigFromAdmin = useCallback((newConfig: SiteConfig) => {
    const normalized = normalizeConfig(newConfig);
    setData((prev) => ({ ...prev, config: normalized }));
    setLocalThemeOverride(normalized.theme);
    setLocalDockOverride(normalized.dock);
    setLocalTopBarOverride(normalized.topBar);
    setLocalWallpaperOverride(normalized.activeWallpaperId);
    saveLocalTerminalPrefs({
      theme: normalized.theme,
      dock: normalized.dock,
      topBar: normalized.topBar,
      activeWallpaperId: normalized.activeWallpaperId,
    });
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        data,
        isLoading,
        error,
        activeTheme,
        activeDock,
        activeTopBar,
        activeWallpaperUrl,
        activeWallpaperMediaType,
        activeWallpaperId,
        reloadPortfolio,
        updateLocalTheme,
        updateLocalDock,
        updateLocalTopBar,
        setLocalWallpaper,
        resetLocalTheme,
        syncConfigFromAdmin,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
