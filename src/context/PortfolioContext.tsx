'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname } from 'next/navigation';
import {
  DockConfig,
  PortfolioBundle,
  SiteConfig,
  TerminalTheme,
  TopBarConfig,
  WallpaperItem,
} from '../types';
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
  loadLocalTerminalPrefs,
  saveLocalTerminalPrefs,
} from '../services/themeStorage';
import { useAuth } from './AuthContext';

interface AppearancePatchPayload {
  theme?: TerminalTheme;
  dock?: DockConfig;
  topBar?: TopBarConfig;
  activeWallpaperId?: string;
}

interface PortfolioContextValue {
  data: PortfolioBundle;
  isLoading: boolean;
  isSyncingAppearance: boolean;
  appearanceSyncError: string | null;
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

function ensureUniqueClientWallpapers(wallpapers: WallpaperItem[]): WallpaperItem[] {
  const seen = new Set<string>();
  return wallpapers.map((wp, idx) => {
    let id = wp.id || `wp-${idx}`;
    if (seen.has(id)) {
      id = `${id}-${idx}`;
    }
    seen.add(id);
    return id === wp.id ? wp : { ...wp, id };
  });
}

function normalizeConfig(raw?: Partial<SiteConfig>): SiteConfig {
  const rawWallpapers =
    raw?.wallpapers && raw.wallpapers.length > 0
      ? ensureUniqueClientWallpapers(raw.wallpapers)
      : DEFAULT_PORTFOLIO_DATA.config.wallpapers;

  const activeId =
    raw?.activeWallpaperId && rawWallpapers.some((w) => w.id === raw.activeWallpaperId)
      ? raw.activeWallpaperId
      : rawWallpapers[0]?.id || 'preset-aurora';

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
    activeWallpaperId: activeId,
    wallpapers: rawWallpapers,
  };
}

function buildInitialPortfolioData(initialData?: PortfolioBundle): PortfolioBundle {
  if (initialData) {
    return {
      ...DEFAULT_PORTFOLIO_DATA,
      ...initialData,
      config: normalizeConfig(initialData.config),
      about: {
        ...DEFAULT_PORTFOLIO_DATA.about,
        ...(initialData.about || {}),
        tools: Array.isArray(initialData.about?.tools)
          ? initialData.about.tools
          : DEFAULT_PORTFOLIO_DATA.about.tools,
        customTools: Array.isArray(initialData.about?.customTools)
          ? initialData.about.customTools
          : [],
      },
      experiences: initialData.experiences || [],
      projects: initialData.projects || [],
      skills: initialData.skills || [],
      education: initialData.education || [],
      testimonials: initialData.testimonials || [],
      contact: initialData.contact || DEFAULT_PORTFOLIO_DATA.contact,
    };
  }

  return {
    ...DEFAULT_PORTFOLIO_DATA,
    config: normalizeConfig(DEFAULT_PORTFOLIO_DATA.config),
  };
}

export const PortfolioProvider: React.FC<{
  children: React.ReactNode;
  initialData?: PortfolioBundle;
}> = ({ children, initialData }) => {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuth();
  const isAuthorizedAdmin = Boolean(isAuthenticated && user?.role === 'admin');

  const [data, setData] = useState<PortfolioBundle>(() => buildInitialPortfolioData(initialData));
  const [isLoading, setIsLoading] = useState(!initialData);
  const [isSyncingAppearance, setIsSyncingAppearance] = useState(false);
  const [appearanceSyncError, setAppearanceSyncError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingPatchRef = useRef<AppearancePatchPayload>({});
  const persistTimerRef = useRef<number | null>(null);
  const persistSeqRef = useRef(0);
  const inFlightPersistRef = useRef<Promise<void> | null>(null);

  const flushAppearancePatch = useCallback(async () => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }

    const payload = { ...pendingPatchRef.current };
    pendingPatchRef.current = {};
    if (Object.keys(payload).length === 0) {
      if (inFlightPersistRef.current) {
        await inFlightPersistRef.current;
      }
      return;
    }

    const seq = ++persistSeqRef.current;
    setIsSyncingAppearance(true);
    setAppearanceSyncError(null);

    const requestPromise = (async () => {
      try {
        const res = await api.patch<{ success: boolean; data: SiteConfig }>(
          '/config/appearance',
          payload
        );
        if (seq === persistSeqRef.current && res.success && res.data) {
          const normalized = normalizeConfig(res.data);
          setData((prev) => ({ ...prev, config: normalized }));
          saveLocalTerminalPrefs({
            theme: normalized.theme,
            dock: normalized.dock,
            topBar: normalized.topBar,
            activeWallpaperId: normalized.activeWallpaperId,
          });
        }
      } catch (err) {
        if (seq === persistSeqRef.current) {
          setAppearanceSyncError(
            err instanceof Error ? err.message : 'Failed to sync appearance changes.'
          );
        }
      } finally {
        if (seq === persistSeqRef.current) {
          setIsSyncingAppearance(false);
        }
      }
    })();

    inFlightPersistRef.current = requestPromise;
    await requestPromise;
    if (inFlightPersistRef.current === requestPromise) {
      inFlightPersistRef.current = null;
    }
  }, []);

  const persistAppearancePatch = useCallback(
    (patch: AppearancePatchPayload, immediate = false) => {
      if (!isAuthorizedAdmin) return;

      pendingPatchRef.current = {
        ...pendingPatchRef.current,
        ...patch,
      };

      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
        persistTimerRef.current = null;
      }

      if (immediate) {
        void flushAppearancePatch();
      } else {
        persistTimerRef.current = window.setTimeout(() => {
          persistTimerRef.current = null;
          void flushAppearancePatch();
        }, 220);
      }
    },
    [isAuthorizedAdmin, flushAppearancePatch]
  );

  useEffect(() => {
    return () => {
      if (persistTimerRef.current !== null) {
        window.clearTimeout(persistTimerRef.current);
      }
    };
  }, []);

  const reloadPortfolio = useCallback(async () => {
    try {
      setError(null);
      // Ensure any pending debounced appearance sync from the top-bar menu finishes before reading DB
      await flushAppearancePatch();
      const res = await api.get<{ success: boolean; data: Partial<PortfolioBundle> }>(
        '/portfolio',
        { cache: 'no-store' }
      );
      if (res.success && res.data) {
        const normalizedConfig = normalizeConfig(res.data.config);
        setData({
          config: normalizedConfig,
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
        saveLocalTerminalPrefs({
          theme: normalizedConfig.theme,
          dock: normalizedConfig.dock,
          topBar: normalizedConfig.topBar,
          activeWallpaperId: normalizedConfig.activeWallpaperId,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load portfolio data.');
    } finally {
      setIsLoading(false);
    }
  }, [flushAppearancePatch]);

  useEffect(() => {
    const cached = loadLocalTerminalPrefs();
    if (cached.theme || cached.dock || cached.topBar || cached.activeWallpaperId) {
      setData((prev) => ({
        ...prev,
        config: normalizeConfig({
          ...prev.config,
          theme: cached.theme || prev.config.theme,
          dock: cached.dock || prev.config.dock,
          topBar: cached.topBar || prev.config.topBar,
          activeWallpaperId: cached.activeWallpaperId || prev.config.activeWallpaperId,
        }),
      }));
    }
    void reloadPortfolio();
  }, [reloadPortfolio]);

  // Cross-tab sync: when /admin/appearance or top-bar Theme menu updates in another tab, reflect immediately
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== 'terminal_portfolio_local_prefs_v1') return;
      const prefs = loadLocalTerminalPrefs();
      setData((prev) => ({
        ...prev,
        config: normalizeConfig({
          ...prev.config,
          theme: prefs.theme || prev.config.theme,
          dock: prefs.dock || prev.config.dock,
          topBar: prefs.topBar || prev.config.topBar,
          activeWallpaperId: prefs.activeWallpaperId || prev.config.activeWallpaperId,
        }),
      }));
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const activeTheme: TerminalTheme = useMemo(() => data.config.theme, [data.config.theme]);

  const activeDock: DockConfig = useMemo(
    () => ({ ...DEFAULT_DOCK_CONFIG, ...data.config.dock }),
    [data.config.dock]
  );

  const activeTopBar: TopBarConfig = useMemo(
    () => ({ ...DEFAULT_TOPBAR_CONFIG, ...data.config.topBar }),
    [data.config.topBar]
  );

  const activeWallpaperId = useMemo(() => {
    const candidate = data.config.activeWallpaperId;
    const exists = data.config.wallpapers.some((w) => w.id === candidate);
    return exists ? candidate : data.config.wallpapers[0]?.id || 'preset-aurora';
  }, [data.config.activeWallpaperId, data.config.wallpapers]);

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

  // Apply homepage SEO meta tags only on "/" so dedicated pages (/projects, /projects/[slug])
  // preserve their own server-generated title, description, keywords, canonical & OG metadata.
  useEffect(() => {
    if (pathname === '/') {
      applySeoMetadata(data.config.seo);
    }
  }, [data.config.seo, pathname]);

  const updateLocalTheme = useCallback(
    (patch: Partial<TerminalTheme>) => {
      setData((prev) => {
        const nextTheme: TerminalTheme = { ...prev.config.theme, ...patch };
        saveLocalTerminalPrefs({ theme: nextTheme });
        persistAppearancePatch({ theme: nextTheme }, false);
        return {
          ...prev,
          config: { ...prev.config, theme: nextTheme },
        };
      });
    },
    [persistAppearancePatch]
  );

  const updateLocalDock = useCallback(
    (patch: Partial<DockConfig>) => {
      setData((prev) => {
        const nextDock: DockConfig = { ...DEFAULT_DOCK_CONFIG, ...prev.config.dock, ...patch };
        saveLocalTerminalPrefs({ dock: nextDock });
        persistAppearancePatch({ dock: nextDock }, true);
        return {
          ...prev,
          config: { ...prev.config, dock: nextDock },
        };
      });
    },
    [persistAppearancePatch]
  );

  const updateLocalTopBar = useCallback(
    (patch: Partial<TopBarConfig>) => {
      setData((prev) => {
        const nextTopBar: TopBarConfig = {
          ...DEFAULT_TOPBAR_CONFIG,
          ...prev.config.topBar,
          ...patch,
        };
        saveLocalTerminalPrefs({ topBar: nextTopBar });
        persistAppearancePatch({ topBar: nextTopBar }, false);
        return {
          ...prev,
          config: { ...prev.config, topBar: nextTopBar },
        };
      });
    },
    [persistAppearancePatch]
  );

  const setLocalWallpaper = useCallback(
    (wallpaperId: string) => {
      setData((prev) => {
        if (!prev.config.wallpapers.some((w) => w.id === wallpaperId)) {
          return prev;
        }
        saveLocalTerminalPrefs({ activeWallpaperId: wallpaperId });
        persistAppearancePatch({ activeWallpaperId: wallpaperId }, true);
        return {
          ...prev,
          config: { ...prev.config, activeWallpaperId: wallpaperId },
        };
      });
    },
    [persistAppearancePatch]
  );

  const resetLocalTheme = useCallback(() => {
    const defaultTheme = { ...DEFAULT_PORTFOLIO_DATA.config.theme };
    const defaultDock = { ...DEFAULT_DOCK_CONFIG };
    const defaultTopBar = { ...DEFAULT_TOPBAR_CONFIG };
    const defaultWallpaperId =
      data.config.wallpapers.find((w) => w.id === 'preset-aurora')?.id ||
      data.config.wallpapers[0]?.id ||
      'preset-aurora';

    saveLocalTerminalPrefs({
      theme: defaultTheme,
      dock: defaultDock,
      topBar: defaultTopBar,
      activeWallpaperId: defaultWallpaperId,
    });

    setData((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        theme: defaultTheme,
        dock: defaultDock,
        topBar: defaultTopBar,
        activeWallpaperId: defaultWallpaperId,
      },
    }));

    persistAppearancePatch(
      {
        theme: defaultTheme,
        dock: defaultDock,
        topBar: defaultTopBar,
        activeWallpaperId: defaultWallpaperId,
      },
      true
    );
  }, [data.config.wallpapers, persistAppearancePatch]);

  const syncConfigFromAdmin = useCallback((newConfig: SiteConfig) => {
    if (persistTimerRef.current !== null) {
      window.clearTimeout(persistTimerRef.current);
      persistTimerRef.current = null;
    }
    pendingPatchRef.current = {};
    persistSeqRef.current += 1;

    const normalized = normalizeConfig(newConfig);
    setData((prev) => ({ ...prev, config: normalized }));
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
        isSyncingAppearance,
        appearanceSyncError,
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
