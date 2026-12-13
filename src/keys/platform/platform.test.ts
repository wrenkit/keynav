import { afterEach, describe, expect, it, vi } from 'vitest';
import { isMacPlatform } from './platform';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isMacPlatform with a source', () => {
  it.each(['MacIntel', 'MacPPC', 'Macintosh', 'iPhone', 'iPad', 'iPod'])(
    'is true for navigator.platform %s',
    (platform) => {
      expect(isMacPlatform({ platform })).toBe(true);
    },
  );

  it.each(['Win32', 'Linux x86_64', 'Linux armv81', 'Android', 'FreeBSD', ''])(
    'is false for navigator.platform %j',
    (platform) => {
      expect(isMacPlatform({ platform })).toBe(false);
    },
  );

  it('prefers userAgentData.platform over the deprecated platform', () => {
    expect(
      isMacPlatform({ platform: 'Win32', userAgentData: { platform: 'macOS' } }),
    ).toBe(true);
    expect(
      isMacPlatform({ platform: 'MacIntel', userAgentData: { platform: 'Windows' } }),
    ).toBe(false);
  });

  it('falls back to platform when userAgentData.platform is empty', () => {
    expect(
      isMacPlatform({ platform: 'MacIntel', userAgentData: { platform: '' } }),
    ).toBe(true);
  });

  it('matches only at the start, so a name that merely contains mac does not count', () => {
    expect(isMacPlatform({ platform: 'Linux (not a Mac)' })).toBe(false);
  });

  it('is false for a source with no platform', () => {
    expect(isMacPlatform({})).toBe(false);
  });
});

describe('isMacPlatform without a source', () => {
  it('reads the global navigator each time it is called, not when the module loads', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(isMacPlatform()).toBe(true);
    vi.stubGlobal('navigator', { platform: 'Win32' });
    expect(isMacPlatform()).toBe(false);
  });

  it('is false when there is no navigator', () => {
    vi.stubGlobal('navigator', undefined);
    expect(isMacPlatform()).toBe(false);
  });
});
