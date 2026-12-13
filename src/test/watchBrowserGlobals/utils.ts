import { BROWSER_GLOBALS } from './constants';
import type { BrowserGlobalsWatch } from './types';

/**
 * Defines `window`, `document` and `ResizeObserver` on `globalThis` as getters that record
 * their name, so a test can prove code never read them. Reading with `typeof` counts. Use it in a
 * test that runs in the Vitest `node` environment, where none of them exist.
 */
export function watchBrowserGlobals(): BrowserGlobalsWatch {
  const touched: string[] = [];
  BROWSER_GLOBALS.forEach((name) => {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get() {
        touched.push(name);
        return undefined;
      },
    });
  });
  return {
    touched,
    stop: () =>
      BROWSER_GLOBALS.forEach((name) => Reflect.deleteProperty(globalThis, name)),
  };
}
