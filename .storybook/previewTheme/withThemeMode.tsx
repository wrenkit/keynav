import { useEffect } from 'react';
import type { Decorator } from '@storybook/react-vite';
import { THEME_GLOBAL, applyThemeMode, resolveThemeMode } from '../themeMode';

/** Marks the preview root with the mode, so a story shown on its own follows the toolbar too. */
export const withThemeMode: Decorator = (Story, { globals }) => {
  const mode = resolveThemeMode(globals[THEME_GLOBAL]);

  useEffect(() => {
    applyThemeMode(mode, document.documentElement);
  }, [mode]);

  return <Story />;
};
