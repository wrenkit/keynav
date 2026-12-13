// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';

let watcher: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watcher?.stop();
  watcher = undefined;
});

describe('createFocusTrap without a DOM', () => {
  it('has none of the browser globals in this environment', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('touches no browser global when the module is imported', async () => {
    watcher = watchBrowserGlobals();
    const { createFocusTrap } = await import('./index');
    expect(typeof createFocusTrap).toBe('function');
    expect(watcher.touched).toEqual([]);
  });

  it('touches no browser global until it is activated', async () => {
    watcher = watchBrowserGlobals();
    const { createFocusTrap } = await import('./index');
    const trap = createFocusTrap({} as HTMLElement, { onDismiss: () => undefined });
    trap.deactivate();
    expect(watcher.touched).toEqual([]);
  });
});
