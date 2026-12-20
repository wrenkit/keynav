import { useEffect, useState } from 'react';

const THEME_ATTRIBUTE = 'data-theme';

function readIsDark(): boolean {
  return document.documentElement.getAttribute(THEME_ATTRIBUTE) !== 'light';
}

/**
 * Whether the preview shows the dark theme, kept in step with the root's `data-theme`
 * attribute. Dark is the default. This reads the attribute directly so the code block does not
 * reach two folders up for the shared theme unit.
 */
export function useIsDarkTheme(): boolean {
  const [dark, setDark] = useState<boolean>(readIsDark);

  useEffect(() => {
    const update = () => setDark(readIsDark());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [THEME_ATTRIBUTE],
    });
    return () => observer.disconnect();
  }, []);

  return dark;
}
