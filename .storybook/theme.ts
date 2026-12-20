import { create } from 'storybook/theming';
import type { ThemeMode } from './themeMode';

const FONTS = {
  fontBase: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontCode: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
};

/** The dark theme, the default: graphite surfaces with a warm amber accent. */
export const keynavDarkTheme = create({
  base: 'dark',
  brandTitle: '@wrenkit/keynav',
  brandTarget: '_self',

  colorPrimary: '#e5993e',
  colorSecondary: '#e5993e',

  appBg: '#15181c',
  appContentBg: '#0e1012',
  appPreviewBg: '#0e1012',
  appBorderColor: '#272c35',
  appBorderRadius: 8,

  textColor: '#eceef0',
  textMutedColor: '#a3aab5',
  textInverseColor: '#0e1012',

  barBg: '#15181c',
  barTextColor: '#a3aab5',
  barSelectedColor: '#f0ab54',
  barHoverColor: '#f0ab54',

  inputBg: '#1c2026',
  inputBorder: '#3a414d',
  inputTextColor: '#eceef0',

  ...FONTS,
});

/** The light theme: warm paper surfaces with a deep ochre accent. */
export const keynavLightTheme = create({
  base: 'light',
  brandTitle: '@wrenkit/keynav',
  brandTarget: '_self',

  colorPrimary: '#9a4305',
  colorSecondary: '#9a4305',

  appBg: '#f1efe9',
  appContentBg: '#f8f7f4',
  appPreviewBg: '#f8f7f4',
  appBorderColor: '#dcd8cf',
  appBorderRadius: 8,

  textColor: '#16181a',
  textMutedColor: '#525860',

  barBg: '#f8f7f4',
  barTextColor: '#525860',
  barSelectedColor: '#9a4305',
  barHoverColor: '#9a4305',

  inputBg: '#ffffff',
  inputBorder: '#b8b2a6',
  inputTextColor: '#16181a',

  ...FONTS,
});

export const KEYNAV_THEMES: Record<ThemeMode, typeof keynavDarkTheme> = {
  dark: keynavDarkTheme,
  light: keynavLightTheme,
};
