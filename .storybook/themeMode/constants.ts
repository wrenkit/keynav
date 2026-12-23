import type { ThemeMode } from './types';

/** The `localStorage` key that keeps the chosen mode between visits. */
export const THEME_STORAGE_KEY = 'keynav-storybook-theme';

/** The mode used when nothing is stored: the documentation is dark-first. */
export const DEFAULT_THEME_MODE: ThemeMode = 'dark';

/** The attribute set on the preview document's root element, which the stylesheets key on. */
export const THEME_ATTRIBUTE = 'data-theme';

/** The Storybook global that carries the mode from the manager toolbar to the preview. */
export const THEME_GLOBAL = 'colorMode';

export const THEME_MODES: ThemeMode[] = ['dark', 'light'];
