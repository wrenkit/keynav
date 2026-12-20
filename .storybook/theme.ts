import { create } from 'storybook/theming';
import type { ThemeMode } from './themeMode';

const FONTS = {
  fontBase: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontCode: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

/** The dark theme, the default: neutral graphite surfaces with a crisp blue accent. */
export const keynavDarkTheme = create({
  base: 'dark',
  brandTitle: '@wrenkit/keynav',
  brandTarget: '_self',

  colorPrimary: '#1f6feb',
  colorSecondary: '#58a6ff',

  appBg: '#161b22',
  appContentBg: '#0d1117',
  appPreviewBg: '#0d1117',
  appBorderColor: '#30363d',
  appBorderRadius: 8,

  textColor: '#e6edf3',
  textMutedColor: '#8b949e',
  textInverseColor: '#ffffff',

  barBg: '#161b22',
  barTextColor: '#8b949e',
  barSelectedColor: '#58a6ff',
  barHoverColor: '#58a6ff',

  inputBg: '#0d1117',
  inputBorder: '#30363d',
  inputTextColor: '#e6edf3',

  ...FONTS,
});

/** The light theme: white and off-white surfaces with a crisp blue accent. */
export const keynavLightTheme = create({
  base: 'light',
  brandTitle: '@wrenkit/keynav',
  brandTarget: '_self',

  colorPrimary: '#0969da',
  colorSecondary: '#0969da',

  appBg: '#f6f8fa',
  appContentBg: '#ffffff',
  appPreviewBg: '#ffffff',
  appBorderColor: '#d0d7de',
  appBorderRadius: 8,

  textColor: '#1f2328',
  textMutedColor: '#57606a',

  barBg: '#ffffff',
  barTextColor: '#57606a',
  barSelectedColor: '#0969da',
  barHoverColor: '#0550ae',

  inputBg: '#ffffff',
  inputBorder: '#d0d7de',
  inputTextColor: '#1f2328',

  ...FONTS,
});

export const KEYNAV_THEMES: Record<ThemeMode, typeof keynavDarkTheme> = {
  dark: keynavDarkTheme,
  light: keynavLightTheme,
};
