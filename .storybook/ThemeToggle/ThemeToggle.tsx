import React from 'react';
import { useEffect } from 'react';
import { Button } from 'storybook/internal/components';
import { useGlobals, useStorybookApi } from 'storybook/manager-api';
import { MoonIcon, SunIcon } from '@storybook/icons';
import { KEYNAV_THEMES } from '../theme';
import {
  THEME_ATTRIBUTE,
  THEME_GLOBAL,
  isThemeMode,
  otherThemeMode,
  readStoredThemeMode,
  resolveThemeMode,
  storeThemeMode,
} from '../themeMode';
import { SWITCH_LABELS, SWITCH_TITLES } from './constants';

/**
 * The toolbar button that switches the Storybook UI, the docs pages and the demos between dark and
 * light. Dark is the default. The choice is kept in `localStorage` and passed to the preview as a
 * Storybook global.
 */
export function ThemeToggle() {
  const [globals, updateGlobals] = useGlobals();
  const api = useStorybookApi();
  const current = globals[THEME_GLOBAL];
  const mode = resolveThemeMode(current);
  const next = otherThemeMode(mode);

  // A fresh visit has no global yet: start from the stored choice, or dark.
  useEffect(() => {
    if (!isThemeMode(current)) updateGlobals({ [THEME_GLOBAL]: readStoredThemeMode() });
  }, [current, updateGlobals]);

  useEffect(() => {
    api.setOptions({ theme: KEYNAV_THEMES[mode] });
    // The manager's own panels read the mode from the root, as the preview does.
    document.documentElement.setAttribute(THEME_ATTRIBUTE, mode);
  }, [api, mode]);

  const toggle = () => {
    storeThemeMode(next);
    updateGlobals({ [THEME_GLOBAL]: next });
  };

  return (
    <Button
      variant='ghost'
      padding='small'
      ariaLabel={SWITCH_TITLES[next]}
      onClick={toggle}
      data-testid='theme-toggle'
    >
      {next === 'light' ? <SunIcon /> : <MoonIcon />}
      {SWITCH_LABELS[next]}
    </Button>
  );
}
