import type { ThemeMode } from '../themeMode';

/** The toolbar button's id. */
export const THEME_TOOL_ID = 'keynav/theme-toggle';

/** What the button says for each mode it would switch to. */
export const SWITCH_LABELS: Record<ThemeMode, string> = {
  dark: 'Dark',
  light: 'Light',
};

/** The accessible name of the button, by the mode it switches to. */
export const SWITCH_TITLES: Record<ThemeMode, string> = {
  dark: 'Switch to dark theme',
  light: 'Switch to light theme',
};
