import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavLayout } from '@core/enums';
import { LINEAR_STEP_NEXT, LINEAR_STEP_PREVIOUS } from './constants';
import type { LinearLayout } from './types';
import { findEnabledId, getLinearKeys, isLinearLayout } from './utils';

const IDS = ['a', 'b', 'c', 'd'];
const NONE_DISABLED: ReadonlySet<string> = new Set();

describe('isLinearLayout', () => {
  it('accepts the vertical and horizontal layouts', () => {
    expect(isLinearLayout(KeynavLayout.Vertical)).toBe(true);
    expect(isLinearLayout(KeynavLayout.Horizontal)).toBe(true);
  });

  it('rejects every other layout', () => {
    expect(isLinearLayout(KeynavLayout.Grid)).toBe(false);
    expect(isLinearLayout(KeynavLayout.Spatial)).toBe(false);
  });
});

describe('getLinearKeys', () => {
  it.each<[LinearLayout, boolean, KeyboardKey, KeyboardKey]>([
    [KeynavLayout.Vertical, false, KeyboardKey.ArrowDown, KeyboardKey.ArrowUp],
    [KeynavLayout.Vertical, true, KeyboardKey.ArrowDown, KeyboardKey.ArrowUp],
    [KeynavLayout.Horizontal, false, KeyboardKey.ArrowRight, KeyboardKey.ArrowLeft],
    [KeynavLayout.Horizontal, true, KeyboardKey.ArrowLeft, KeyboardKey.ArrowRight],
  ])(
    'maps %s with rtl %s to next %s and previous %s',
    (layout, rtl, next, previous) => {
      expect(getLinearKeys(layout, rtl)).toEqual({ next, previous });
    },
  );

  it('treats a missing rtl as left to right', () => {
    expect(getLinearKeys(KeynavLayout.Horizontal)).toEqual({
      next: KeyboardKey.ArrowRight,
      previous: KeyboardKey.ArrowLeft,
    });
  });
});

describe('findEnabledId', () => {
  it('finds the next enabled id after an index', () => {
    expect(findEnabledId(IDS, 1, LINEAR_STEP_NEXT, false, NONE_DISABLED)).toBe('c');
  });

  it('finds the previous enabled id before an index', () => {
    expect(findEnabledId(IDS, 2, LINEAR_STEP_PREVIOUS, false, NONE_DISABLED)).toBe('b');
  });

  it('skips disabled ids in both directions', () => {
    const disabled = new Set(['b', 'c']);
    expect(findEnabledId(IDS, 0, LINEAR_STEP_NEXT, false, disabled)).toBe('d');
    expect(findEnabledId(IDS, 3, LINEAR_STEP_PREVIOUS, false, disabled)).toBe('a');
  });

  it('returns null past either end without wrap', () => {
    expect(findEnabledId(IDS, 3, LINEAR_STEP_NEXT, false, NONE_DISABLED)).toBeNull();
    expect(
      findEnabledId(IDS, 0, LINEAR_STEP_PREVIOUS, false, NONE_DISABLED),
    ).toBeNull();
  });

  it('returns null when only disabled ids lie ahead and wrap is off', () => {
    expect(
      findEnabledId(IDS, 1, LINEAR_STEP_NEXT, false, new Set(['c', 'd'])),
    ).toBeNull();
    expect(
      findEnabledId(IDS, 2, LINEAR_STEP_PREVIOUS, false, new Set(['a', 'b'])),
    ).toBeNull();
  });

  it('wraps past either end', () => {
    expect(findEnabledId(IDS, 3, LINEAR_STEP_NEXT, true, NONE_DISABLED)).toBe('a');
    expect(findEnabledId(IDS, 0, LINEAR_STEP_PREVIOUS, true, NONE_DISABLED)).toBe('d');
  });

  it('wraps over disabled ids at the edges', () => {
    expect(findEnabledId(IDS, 2, LINEAR_STEP_NEXT, true, new Set(['d', 'a']))).toBe(
      'b',
    );
    expect(findEnabledId(IDS, 1, LINEAR_STEP_PREVIOUS, true, new Set(['a', 'd']))).toBe(
      'c',
    );
  });

  it('comes back to the start index when every other id is disabled and wrap is on', () => {
    const disabled = new Set(['a', 'c', 'd']);
    expect(findEnabledId(IDS, 1, LINEAR_STEP_NEXT, true, disabled)).toBe('b');
    expect(findEnabledId(IDS, 1, LINEAR_STEP_PREVIOUS, true, disabled)).toBe('b');
  });

  it('finds the first and last enabled ids from outside the list', () => {
    const disabled = new Set(['a', 'd']);
    expect(findEnabledId(IDS, -1, LINEAR_STEP_NEXT, false, disabled)).toBe('b');
    expect(findEnabledId(IDS, IDS.length, LINEAR_STEP_PREVIOUS, false, disabled)).toBe(
      'c',
    );
  });

  it('returns null for an empty list and for a list with every id disabled', () => {
    expect(findEnabledId([], -1, LINEAR_STEP_NEXT, true, NONE_DISABLED)).toBeNull();
    expect(findEnabledId(IDS, 0, LINEAR_STEP_NEXT, true, new Set(IDS))).toBeNull();
  });
});
