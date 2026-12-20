import {
  DEFAULT_THEME_MODE,
  THEME_ATTRIBUTE,
  THEME_MODES,
  THEME_STORAGE_KEY,
} from './constants';
import type { ThemeMode } from './types';

export function isThemeMode(value: unknown): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode);
}

/** The stored mode, or the dark default when nothing is stored or storage is unavailable. */
export function readStoredThemeMode(): ThemeMode {
  try {
    const stored = globalThis.localStorage?.getItem(THEME_STORAGE_KEY);
    return isThemeMode(stored) ? stored : DEFAULT_THEME_MODE;
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

export function storeThemeMode(mode: ThemeMode): void {
  try {
    globalThis.localStorage?.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage can be blocked; the mode still applies for this visit.
  }
}

export function otherThemeMode(mode: ThemeMode): ThemeMode {
  return mode === 'dark' ? 'light' : 'dark';
}

/**
 * The mode to show: the Storybook global when the toolbar set one, otherwise the stored choice,
 * otherwise dark.
 */
export function resolveThemeMode(globalValue: unknown): ThemeMode {
  return isThemeMode(globalValue) ? globalValue : readStoredThemeMode();
}

/** Marks the preview document root, which switches every token in the stylesheets. */
export function applyThemeMode(mode: ThemeMode, root: HTMLElement): void {
  root.setAttribute(THEME_ATTRIBUTE, mode);
}
