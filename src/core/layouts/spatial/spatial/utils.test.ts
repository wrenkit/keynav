import { describe, expect, it } from 'vitest';
import { Direction } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { compareFarthest, getArrowDirection, pickWrapTarget } from './utils';

const CURRENT = { left: 200, top: 100, width: 100, height: 40 };

function at(id: string, left: number, top: number, width = 100, height = 40) {
  return { id, box: { left, top, width, height } };
}

describe('getArrowDirection', () => {
  it.each([
    [KeyboardKey.ArrowUp, Direction.Up],
    [KeyboardKey.ArrowDown, Direction.Down],
    [KeyboardKey.ArrowLeft, Direction.Left],
    [KeyboardKey.ArrowRight, Direction.Right],
  ])('maps %s to %s', (key, direction) => {
    expect(getArrowDirection(key)).toBe(direction);
  });

  it.each([KeyboardKey.Home, KeyboardKey.PageUp, 'a', 'constructor', '__proto__', ''])(
    'is undefined for %j',
    (key) => {
      expect(getArrowDirection(key)).toBeUndefined();
    },
  );
});

describe('compareFarthest', () => {
  const base = { id: 'x', index: 0, main: 10, cross: 5 };

  it('puts the larger main distance first', () => {
    expect(compareFarthest({ ...base, main: 30 }, base)).toBeLessThan(0);
    expect(compareFarthest(base, { ...base, main: 30 })).toBeGreaterThan(0);
  });

  it('then the smaller cross distance', () => {
    expect(compareFarthest({ ...base, cross: 1 }, base)).toBeLessThan(0);
    expect(compareFarthest(base, { ...base, cross: 1 })).toBeGreaterThan(0);
  });

  it('then the earlier document index', () => {
    expect(compareFarthest(base, { ...base, index: 1 })).toBeLessThan(0);
    expect(compareFarthest({ ...base, index: 1 }, base)).toBeGreaterThan(0);
  });

  it('is zero for the same neighbor', () => {
    expect(compareFarthest(base, base)).toBe(0);
  });
});

describe('pickWrapTarget', () => {
  it('picks the farthest item behind, in the band, for Right', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('near', 100, 100), at('far', 0, 100), at('mid', 50, 100)],
        direction: Direction.Right,
      }),
    ).toBe('far');
  });

  it('picks the farthest item below for Up, and above for Down', () => {
    const candidates = [at('low', 200, 400), at('high', 200, 0), at('mid', 200, 200)];
    expect(
      pickWrapTarget({ current: CURRENT, candidates, direction: Direction.Up }),
    ).toBe('low');
    expect(
      pickWrapTarget({ current: CURRENT, candidates, direction: Direction.Down }),
    ).toBe('high');
  });

  it('picks the farthest right for Left', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('a', 0, 100), at('b', 400, 100), at('c', 600, 100)],
        direction: Direction.Left,
      }),
    ).toBe('c');
  });

  it('ignores items outside the band, however far they are', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('otherRow', 0, 300), at('sameRow', 100, 100)],
        direction: Direction.Right,
      }),
    ).toBe('sameRow');
  });

  it('keeps an item whose center is exactly at the edge of the band', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('edge', 0, 120)],
        direction: Direction.Right,
      }),
    ).toBe('edge');
  });

  it('ignores items that are not behind, level with the current item included', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('level', 200, 100), at('ahead', 400, 100)],
        direction: Direction.Right,
      }),
    ).toBeNull();
  });

  it('breaks a tie in distance by the smaller cross distance, then document order', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('off', 0, 110), at('centered', 0, 100)],
        direction: Direction.Right,
      }),
    ).toBe('centered');
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('first', 0, 110), at('second', 0, 90)],
        direction: Direction.Right,
      }),
    ).toBe('first');
  });

  it('uses rowTolerance for the band', () => {
    const candidates = [at('shifted', 0, 160)];
    expect(
      pickWrapTarget({ current: CURRENT, candidates, direction: Direction.Right }),
    ).toBeNull();
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates,
        direction: Direction.Right,
        rowTolerance: 60,
      }),
    ).toBe('shifted');
  });

  it('flips Left and Right for rtl', () => {
    expect(
      pickWrapTarget({
        current: CURRENT,
        candidates: [at('left', 0, 100), at('right', 400, 100)],
        direction: Direction.Right,
        rtl: true,
      }),
    ).toBe('right');
  });

  it('is null with no candidates', () => {
    expect(
      pickWrapTarget({ current: CURRENT, candidates: [], direction: Direction.Right }),
    ).toBeNull();
  });
});
