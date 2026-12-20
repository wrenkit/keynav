import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeynavSelection, SelectMode } from '../enums';
import {
  canSelect,
  getClickSelectMode,
  getOrderedIds,
  getRangeIds,
  isSameIds,
  pruneSelection,
} from './utils';

const IDS = ['a', 'b', 'c', 'd', 'e'];
const none = new Set<string>();

describe('getRangeIds', () => {
  it('returns the ids from the anchor to the id, both included, in list order', () => {
    expect(getRangeIds(IDS, none, 'b', 'd')).toEqual(['b', 'c', 'd']);
  });

  it('is the same range when the id comes before the anchor', () => {
    expect(getRangeIds(IDS, none, 'd', 'b')).toEqual(['b', 'c', 'd']);
  });

  it('is just the id when it is the anchor', () => {
    expect(getRangeIds(IDS, none, 'c', 'c')).toEqual(['c']);
  });

  it('skips disabled ids inside the range', () => {
    expect(getRangeIds(IDS, new Set(['c']), 'a', 'e')).toEqual(['a', 'b', 'd', 'e']);
  });

  it('leaves out a disabled anchor but keeps the enabled rest', () => {
    expect(getRangeIds(IDS, new Set(['b']), 'b', 'd')).toEqual(['c', 'd']);
  });

  it('is empty when the anchor is not in the list', () => {
    expect(getRangeIds(IDS, none, 'x', 'c')).toEqual([]);
  });

  it('is empty when the id is not in the list', () => {
    expect(getRangeIds(IDS, none, 'e', 'x')).toEqual([]);
  });
});

describe('getOrderedIds', () => {
  it('puts the ids in list order and drops unknown and repeated ids', () => {
    expect(getOrderedIds(IDS, ['d', 'x', 'b', 'd'])).toEqual(['b', 'd']);
  });

  it('is empty for no ids', () => {
    expect(getOrderedIds(IDS, [])).toEqual([]);
  });
});

describe('canSelect', () => {
  it('is true for a known, enabled id when selection is on', () => {
    expect(canSelect('b', IDS, none, KeynavSelection.Single)).toBe(true);
    expect(canSelect('b', IDS, none, KeynavSelection.Multiple)).toBe(true);
  });

  it('is false for selection none, an unknown id and a disabled id', () => {
    expect(canSelect('b', IDS, none, KeynavSelection.None)).toBe(false);
    expect(canSelect('x', IDS, none, KeynavSelection.Multiple)).toBe(false);
    expect(canSelect('b', IDS, new Set(['b']), KeynavSelection.Multiple)).toBe(false);
  });
});

describe('pruneSelection', () => {
  it('removes ids that are no longer in the list, keeping the order it had', () => {
    expect(pruneSelection(['d', 'x', 'b'], IDS, KeynavSelection.Multiple)).toEqual([
      'd',
      'b',
    ]);
  });

  it('keeps a disabled id that is selected', () => {
    expect(pruneSelection(['b'], IDS, KeynavSelection.Multiple)).toEqual(['b']);
  });

  it('keeps only the first remaining id in single mode', () => {
    expect(pruneSelection(['x', 'd', 'b'], IDS, KeynavSelection.Single)).toEqual(['d']);
  });

  it('is empty when selection is none', () => {
    expect(pruneSelection(['a', 'b'], IDS, KeynavSelection.None)).toEqual([]);
  });
});

describe('isSameIds', () => {
  it('compares length and order', () => {
    expect(isSameIds(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(isSameIds(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(isSameIds(['a'], ['a', 'b'])).toBe(false);
    expect(isSameIds([], [])).toBe(true);
  });
});

describe('getClickSelectMode', () => {
  const PLATFORMS = [
    {
      name: 'macOS',
      platform: 'MacIntel',
      command: { metaKey: true },
      other: { ctrlKey: true },
    },
    {
      name: 'Windows',
      platform: 'Win32',
      command: { ctrlKey: true },
      other: { metaKey: true },
    },
  ];

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(PLATFORMS)('on $name', ({ platform, command, other }) => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform });
    });

    it('replaces for a plain click', () => {
      expect(getClickSelectMode(new MouseEvent('click'))).toBe(SelectMode.Replace);
    });

    it('toggles for a click with the toggle modifier', () => {
      expect(getClickSelectMode(new MouseEvent('click', command))).toBe(
        SelectMode.Toggle,
      );
    });

    it('selects a range for a click with Shift', () => {
      expect(getClickSelectMode(new MouseEvent('click', { shiftKey: true }))).toBe(
        SelectMode.Range,
      );
    });

    it('lets the toggle modifier win over Shift', () => {
      expect(
        getClickSelectMode(new MouseEvent('click', { ...command, shiftKey: true })),
      ).toBe(SelectMode.Toggle);
    });

    it('replaces for the modifier of the other platform and for Alt', () => {
      expect(getClickSelectMode(new MouseEvent('click', other))).toBe(
        SelectMode.Replace,
      );
      expect(getClickSelectMode(new MouseEvent('click', { altKey: true }))).toBe(
        SelectMode.Replace,
      );
    });
  });

  it('reads the modifiers of a React synthetic event, which has the same fields', () => {
    expect(
      getClickSelectMode({
        altKey: false,
        ctrlKey: false,
        metaKey: false,
        shiftKey: true,
      }),
    ).toBe(SelectMode.Range);
  });
});
