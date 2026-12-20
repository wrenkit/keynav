import { useEffect, useState } from 'react';
import { THEME_ATTRIBUTE } from '../constants';
import type { ThemeMode } from '../types';
import { resolveThemeMode } from '../utils';

function readDocumentThemeMode(): ThemeMode {
  const attribute = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return attribute === 'light' ? 'light' : resolveThemeMode(undefined);
}

/** The mode the preview document is showing now, kept in step with its `data-theme` attribute. */
export function useThemeMode(): ThemeMode {
  const [mode, setMode] = useState<ThemeMode>(readDocumentThemeMode);

  useEffect(() => {
    const update = () => setMode(readDocumentThemeMode());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [THEME_ATTRIBUTE],
    });
    return () => observer.disconnect();
  }, []);

  return mode;
}
