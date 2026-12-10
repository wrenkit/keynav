// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';

let watch: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watch?.stop();
  watch = undefined;
});

describe('watchBrowserGlobals', () => {
  it('records nothing when no browser global is read', () => {
    watch = watchBrowserGlobals();
    expect(watch.touched).toEqual([]);
  });

  it('records each browser global that is read, including through typeof', () => {
    watch = watchBrowserGlobals();
    void typeof window;
    void typeof document;
    void typeof ResizeObserver;
    expect(watch.touched).toEqual(['window', 'document', 'ResizeObserver']);
  });

  it('records a global every time it is read', () => {
    watch = watchBrowserGlobals();
    void typeof window;
    void typeof window;
    expect(watch.touched).toEqual(['window', 'window']);
  });

  it('removes the traps on stop, so the globals are undefined again', () => {
    watch = watchBrowserGlobals();
    watch.stop();
    expect('window' in globalThis).toBe(false);
    expect('document' in globalThis).toBe(false);
    expect('ResizeObserver' in globalThis).toBe(false);
  });
});
