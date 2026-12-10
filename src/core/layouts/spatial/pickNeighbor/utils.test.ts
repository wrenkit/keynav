import { describe, expect, it } from 'vitest';
import { Direction } from '@core/enums';
import {
  compareNeighbors,
  flipDirectionForRtl,
  getBandRadius,
  getCenter,
  isValidRowTolerance,
} from './utils';

const BOX = { left: 10, top: 20, width: 100, height: 40 };

describe('getCenter', () => {
  it('is the middle of the box', () => {
    expect(getCenter(BOX)).toEqual({ x: 60, y: 40 });
  });

  it('is the corner for a box with no size', () => {
    expect(getCenter({ left: 5, top: 7, width: 0, height: 0 })).toEqual({ x: 5, y: 7 });
  });

  it('works for a box with a negative position', () => {
    expect(getCenter({ left: -100, top: -50, width: 100, height: 50 })).toEqual({
      x: -50,
      y: -25,
    });
  });
});

describe('flipDirectionForRtl', () => {
  it.each([
    [Direction.Left, Direction.Right],
    [Direction.Right, Direction.Left],
    [Direction.Up, Direction.Up],
    [Direction.Down, Direction.Down],
  ])('turns %s into %s when rtl is on', (direction, expected) => {
    expect(flipDirectionForRtl(direction, true)).toBe(expected);
  });

  it.each([Direction.Left, Direction.Right, Direction.Up, Direction.Down])(
    'leaves %s alone when rtl is off or not set',
    (direction) => {
      expect(flipDirectionForRtl(direction, false)).toBe(direction);
      expect(flipDirectionForRtl(direction, undefined)).toBe(direction);
    },
  );
});

describe('isValidRowTolerance', () => {
  it.each([0, 1, 12.5])('accepts %s', (value) => {
    expect(isValidRowTolerance(value)).toBe(true);
  });

  it.each([undefined, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects %s',
    (value) => {
      expect(isValidRowTolerance(value)).toBe(false);
    },
  );
});

describe('getBandRadius', () => {
  it('is half the height for Left and Right', () => {
    expect(getBandRadius(BOX, Direction.Left)).toBe(20);
    expect(getBandRadius(BOX, Direction.Right)).toBe(20);
  });

  it('is half the width for Up and Down', () => {
    expect(getBandRadius(BOX, Direction.Up)).toBe(50);
    expect(getBandRadius(BOX, Direction.Down)).toBe(50);
  });

  it('is rowTolerance for every direction when it is valid', () => {
    [Direction.Left, Direction.Right, Direction.Up, Direction.Down].forEach(
      (direction) => {
        expect(getBandRadius(BOX, direction, 7)).toBe(7);
        expect(getBandRadius(BOX, direction, 0)).toBe(0);
      },
    );
  });

  it('ignores a rowTolerance that is not valid', () => {
    expect(getBandRadius(BOX, Direction.Right, -3)).toBe(20);
    expect(getBandRadius(BOX, Direction.Right, Number.NaN)).toBe(20);
  });
});

describe('compareNeighbors', () => {
  const near = { id: 'near', index: 5, main: 10, cross: 9 };

  it('puts the smaller main distance first', () => {
    expect(
      compareNeighbors(near, { id: 'far', index: 0, main: 11, cross: 0 }),
    ).toBeLessThan(0);
    expect(
      compareNeighbors({ id: 'far', index: 0, main: 11, cross: 0 }, near),
    ).toBeGreaterThan(0);
  });

  it('puts the smaller cross distance first when the main distance is equal', () => {
    expect(
      compareNeighbors(near, { id: 'wide', index: 0, main: 10, cross: 10 }),
    ).toBeLessThan(0);
  });

  it('puts the earlier document index first when both distances are equal', () => {
    expect(
      compareNeighbors(near, { id: 'later', index: 6, main: 10, cross: 9 }),
    ).toBeLessThan(0);
    expect(
      compareNeighbors(near, { id: 'earlier', index: 4, main: 10, cross: 9 }),
    ).toBeGreaterThan(0);
  });

  it('is zero for the same neighbor', () => {
    expect(compareNeighbors(near, near)).toBe(0);
  });
});
