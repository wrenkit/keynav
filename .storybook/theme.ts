import { create } from 'storybook/theming';

/** The light theme of the Storybook UI and of the docs pages, matching the docs design tokens. */
export const keynavTheme = create({
  base: 'light',
  brandTitle: '@wrenkit/keynav',
  brandTarget: '_self',

  colorPrimary: '#1d4ed8',
  colorSecondary: '#1d4ed8',

  appBg: '#f5f7fa',
  appContentBg: '#ffffff',
  appPreviewBg: '#ffffff',
  appBorderColor: '#d5dbe4',
  appBorderRadius: 8,

  textColor: '#14181f',
  textMutedColor: '#4a5363',
  barTextColor: '#4a5363',
  barSelectedColor: '#1d4ed8',

  fontBase: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  fontCode: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
});
