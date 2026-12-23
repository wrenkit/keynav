import { describe, expect, it } from 'vitest';
import { splitEntryName } from './utils';

describe('splitEntryName', () => {
  it('splits an entry point after each slash and keeps the slashes', () => {
    expect(splitEntryName('@wrenkit/keynav/use-focus-trap')).toEqual([
      '@wrenkit/',
      'keynav/',
      'use-focus-trap',
    ]);
  });

  it('gives the name back when the parts are joined', () => {
    for (const entry of ['@wrenkit/keynav', '@wrenkit/keynav/core', 'plain'])
      expect(splitEntryName(entry).join('')).toBe(entry);
  });

  it('keeps a name without a slash as one part', () => {
    expect(splitEntryName('plain')).toEqual(['plain']);
  });
});
