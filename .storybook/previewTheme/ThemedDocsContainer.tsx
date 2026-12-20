import { DocsContainer } from '@storybook/addon-docs/blocks';
import type { DocsContainerProps } from '@storybook/addon-docs/blocks';
import { useEffect } from 'react';
import { KEYNAV_THEMES } from '../theme';
import { THEME_GLOBAL, applyThemeMode, resolveThemeMode } from '../themeMode';

/**
 * The docs page sits in a `main` landmark, so axe's best-practice `landmark-one-main` and
 * `region` rules find every part of the page inside a landmark.
 *
 * The docs container, themed with the mode the toolbar chose, which it also marks on the root. */
export function ThemedDocsContainer({ context, children }: DocsContainerProps) {
  const mode = resolveThemeMode(context.store.userGlobals.globals[THEME_GLOBAL]);

  useEffect(() => {
    applyThemeMode(mode, document.documentElement);
  }, [mode]);

  return (
    <DocsContainer context={context} theme={KEYNAV_THEMES[mode]}>
      <main className='sbdocs-main'>{children}</main>
    </DocsContainer>
  );
}
