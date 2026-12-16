'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AdminThemeColors, AdminThemeItem } from '../types';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

export const DEFAULT_ADMIN_THEME_COLORS: AdminThemeColors = {
  bgBase: '#020617',
  bgSidebar: '#020617',
  bgCard: '#0f172a',
  bgInput: '#020617',
  borderColor: '#1e293b',
  primaryColor: '#38bdf8',
  primaryText: '#020617',
  textPrimary: '#f1f5f9',
  textMuted: '#94a3b8',
};

export function applyAdminThemeCssVars(colors: AdminThemeColors): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--admin-bg', colors.bgBase);
  root.style.setProperty('--admin-sidebar', colors.bgSidebar);
  root.style.setProperty('--admin-card', colors.bgCard);
  root.style.setProperty('--admin-input', colors.bgInput);
  root.style.setProperty('--admin-border', colors.borderColor);
  root.style.setProperty('--admin-primary', colors.primaryColor);
  root.style.setProperty('--admin-primary-text', colors.primaryText);
  root.style.setProperty('--admin-text', colors.textPrimary);
  root.style.setProperty('--admin-muted', colors.textMuted);
}

interface AdminThemeResponse {
  success: boolean;
  message?: string;
  data: {
    themes: AdminThemeItem[];
    activeTheme: AdminThemeItem | null;
    theme?: AdminThemeItem;
  };
}

interface AdminThemeContextValue {
  themes: AdminThemeItem[];
  activeTheme: AdminThemeItem | null;
  activeColors: AdminThemeColors;
  isLoading: boolean;
  reloadThemes: () => Promise<void>;
  activateTheme: (id: string) => Promise<string>;
  createTheme: (payload: {
    name: string;
    colors: AdminThemeColors;
    activate?: boolean;
  }) => Promise<string>;
  updateTheme: (
    id: string,
    payload: { name: string; colors: AdminThemeColors; activate?: boolean }
  ) => Promise<string>;
  deleteTheme: (id: string) => Promise<string>;
}

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

export const AdminThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, user } = useAuth();
  const isAdmin = Boolean(isAuthenticated && user?.role === 'admin');

  const [themes, setThemes] = useState<AdminThemeItem[]>([]);
  const [activeTheme, setActiveTheme] = useState<AdminThemeItem | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const activeColors = activeTheme?.colors || DEFAULT_ADMIN_THEME_COLORS;

  // Apply DB theme CSS variables (never persisted to localStorage)
  useEffect(() => {
    applyAdminThemeCssVars(activeColors);
  }, [activeColors]);

  // Load active admin theme colors immediately (even before JWT check finishes)
  // so ProtectedRoute / redirecting / AdminLoginPage always match the active Admin theme.
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await api.get<{
          success: boolean;
          data?: { activeTheme: AdminThemeItem | null };
        }>('/admin-themes/active', { skipAuthRefresh: true, cache: 'no-store' });
        if (mounted && res.success && res.data?.activeTheme) {
          setActiveTheme((prev) => prev || res.data!.activeTheme);
        }
      } catch {
        // Keep default tokens if offline
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const reloadThemes = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    try {
      const res = await api.get<AdminThemeResponse>('/admin-themes');
      if (res.success && res.data) {
        setThemes(res.data.themes || []);
        setActiveTheme(res.data.activeTheme || res.data.themes?.[0] || null);
      }
    } catch {
      // Fall back to active or default tokens if offline
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      reloadThemes();
    } else {
      setThemes([]);
    }
  }, [isAdmin, reloadThemes]);

  const activateTheme = useCallback(async (id: string): Promise<string> => {
    const res = await api.patch<AdminThemeResponse>(`/admin-themes/${id}/activate`, {});
    if (res.data) {
      setThemes(res.data.themes || []);
      setActiveTheme(res.data.activeTheme || null);
    }
    return res.message || 'Admin theme activated.';
  }, []);

  const createTheme = useCallback(
    async (payload: {
      name: string;
      colors: AdminThemeColors;
      activate?: boolean;
    }): Promise<string> => {
      const res = await api.post<AdminThemeResponse>('/admin-themes', payload);
      if (res.data) {
        setThemes(res.data.themes || []);
        setActiveTheme(res.data.activeTheme || null);
      }
      return res.message || 'Custom theme created.';
    },
    []
  );

  const updateTheme = useCallback(
    async (
      id: string,
      payload: { name: string; colors: AdminThemeColors; activate?: boolean }
    ): Promise<string> => {
      const res = await api.put<AdminThemeResponse>(`/admin-themes/${id}`, payload);
      if (res.data) {
        setThemes(res.data.themes || []);
        setActiveTheme(res.data.activeTheme || null);
      }
      return res.message || 'Custom theme updated.';
    },
    []
  );

  const deleteTheme = useCallback(async (id: string): Promise<string> => {
    const res = await api.delete<AdminThemeResponse>(`/admin-themes/${id}`);
    if (res.data) {
      setThemes(res.data.themes || []);
      setActiveTheme(res.data.activeTheme || null);
    }
    return res.message || 'Custom theme deleted.';
  }, []);

  return (
    <AdminThemeContext.Provider
      value={{
        themes,
        activeTheme,
        activeColors,
        isLoading,
        reloadThemes,
        activateTheme,
        createTheme,
        updateTheme,
        deleteTheme,
      }}
    >
      {children}
    </AdminThemeContext.Provider>
  );
};

export function useAdminTheme(): AdminThemeContextValue {
  const ctx = useContext(AdminThemeContext);
  if (!ctx) {
    throw new Error('useAdminTheme must be used inside AdminThemeProvider');
  }
  return ctx;
}
