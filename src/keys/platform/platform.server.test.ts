// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchBrowserGlobals } from '@test/watchBrowserGlobals';
import type { BrowserGlobalsWatch } from '@test/watchBrowserGlobals';
import { isMacPlatform } from './platform';

let watch: BrowserGlobalsWatch | undefined;

afterEach(() => {
  watch?.stop();
  watch = undefined;
  vi.unstubAllGlobals();
});

describe('isMacPlatform on the server', () => {
  it('imports and runs with no navigator, window or document', () => {
    watch = watchBrowserGlobals();
    vi.stubGlobal('navigator', undefined);
    expect(isMacPlatform()).toBe(false);
    expect(watch.touched).toEqual([]);
  });

  it('reads nothing when it is imported, only when it is called', () => {
    const read = vi.fn(() => 'MacIntel');
    vi.stubGlobal('navigator', {
      get platform() {
        return read();
      },
    });
    expect(read).not.toHaveBeenCalled();
    expect(isMacPlatform()).toBe(true);
    expect(read).toHaveBeenCalledTimes(1);
  });
});
