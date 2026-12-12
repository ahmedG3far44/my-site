import { LocalTerminalPrefs, TerminalTheme } from '../types';

const STORAGE_KEY = 'terminal_portfolio_local_prefs_v1';

export function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '11, 16, 27';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

export function applyThemeCssVariables(theme: TerminalTheme): void {
  const root = document.documentElement;
  root.style.setProperty('--terminal-bg-rgb', hexToRgbString(theme.bgColor));
  root.style.setProperty('--terminal-opacity', String(theme.bgOpacity));
  root.style.setProperty('--terminal-blur', `${theme.blurPx}px`);
  root.style.setProperty('--terminal-radius', `${theme.borderRadius}px`);
  root.style.setProperty('--terminal-accent', theme.accentColor);
  root.style.setProperty('--terminal-text', theme.textColor);
}

export function loadLocalTerminalPrefs(): LocalTerminalPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as LocalTerminalPrefs;
  } catch {
    return {};
  }
}

export function saveLocalTerminalPrefs(partial: Partial<LocalTerminalPrefs>): LocalTerminalPrefs {
  const current = loadLocalTerminalPrefs();
  const next: LocalTerminalPrefs = { ...current, ...partial };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function clearLocalTerminalPrefs(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
