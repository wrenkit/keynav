import { describe, expect, it } from 'vitest';
import { GRID_STEP_BACKWARD, GRID_STEP_FORWARD, MIN_PAGE_ROWS } from './constants';
import {
  findEnabledIndex,
  getColumnCandidates,
  getGridIndex,
  getGridPosition,
  getIndexRange,
  getRowCandidates,
  getRowCount,
  getRowPitch,
  getRowRange,
  getVisibleRowCount,
  inferColumnCount,
  parseColumns,
  toAriaIndices,
} from './utils';

describe('getGridPosition and getGridIndex', () => {
  it.each([
    [0, 3, { row: 0, column: 0 }],
    [1, 3, { row: 0, column: 1 }],
    [2, 3, { row: 0, column: 2 }],
    [3, 3, { row: 1, column: 0 }],
    [7, 3, { row: 2, column: 1 }],
    [4, 1, { row: 4, column: 0 }],
    [4, 8, { row: 0, column: 4 }],
  ])('maps index %s with %s columns to %o and back', (index, columns, position) => {
    expect(getGridPosition(index, columns)).toEqual(position);
    expect(getGridIndex(position, columns)).toBe(index);
  });
});

describe('getRowCount', () => {
  it.each([
    [0, 3, 0],
    [1, 3, 1],
    [3, 3, 1],
    [4, 3, 2],
    [8, 3, 3],
    [9, 3, 3],
    [5, 1, 5],
    [2, 6, 1],
  ])('counts %s items in %s columns as %s rows', (count, columns, rows) => {
    expect(getRowCount(count, columns)).toBe(rows);
  });
});

describe('getRowRange', () => {
  it('spans a full row', () => {
    expect(getRowRange(1, 3, 8)).toEqual({ start: 3, end: 5 });
  });

  it('ends a ragged last row at the last item', () => {
    expect(getRowRange(2, 3, 8)).toEqual({ start: 6, end: 7 });
  });
});

describe('getIndexRange', () => {
  it('lists indexes from start to end, both included', () => {
    expect(getIndexRange(2, 4)).toEqual([2, 3, 4]);
    expect(getIndexRange(3, 3)).toEqual([3]);
  });

  it('is empty when start is past end', () => {
    expect(getIndexRange(4, 2)).toEqual([]);
  });
});

describe('getRowCandidates', () => {
  it('stops at the row end without wrap', () => {
    expect(getRowCandidates(3, 3, 8, GRID_STEP_FORWARD, false)).toEqual([4, 5]);
    expect(getRowCandidates(5, 3, 8, GRID_STEP_FORWARD, false)).toEqual([]);
    expect(getRowCandidates(7, 3, 8, GRID_STEP_FORWARD, false)).toEqual([]);
  });

  it('stops at the row start without wrap', () => {
    expect(getRowCandidates(5, 3, 8, GRID_STEP_BACKWARD, false)).toEqual([4, 3]);
    expect(getRowCandidates(3, 3, 8, GRID_STEP_BACKWARD, false)).toEqual([]);
  });

  it('runs on into the next rows with wrap, up to the last item', () => {
    expect(getRowCandidates(2, 3, 8, GRID_STEP_FORWARD, true)).toEqual([3, 4, 5, 6, 7]);
    expect(getRowCandidates(7, 3, 8, GRID_STEP_FORWARD, true)).toEqual([]);
  });

  it('runs back into the previous rows with wrap, down to the first item', () => {
    expect(getRowCandidates(4, 3, 8, GRID_STEP_BACKWARD, true)).toEqual([3, 2, 1, 0]);
    expect(getRowCandidates(0, 3, 8, GRID_STEP_BACKWARD, true)).toEqual([]);
  });
});

describe('getColumnCandidates', () => {
  it('lists the cells below in the same column, one row down first', () => {
    expect(getColumnCandidates(1, 3, 9, GRID_STEP_FORWARD, 1)).toEqual([4, 7]);
  });

  it('lists the cells above in the same column, one row up first', () => {
    expect(getColumnCandidates(7, 3, 9, GRID_STEP_BACKWARD, 1)).toEqual([4, 1]);
  });

  it('uses the last item for a column the ragged last row lacks', () => {
    expect(getColumnCandidates(5, 3, 8, GRID_STEP_FORWARD, 1)).toEqual([7]);
    expect(getColumnCandidates(2, 3, 8, GRID_STEP_FORWARD, 1)).toEqual([5, 7]);
  });

  it('starts several rows away and then keeps going in that direction', () => {
    expect(getColumnCandidates(0, 3, 12, GRID_STEP_FORWARD, 2)).toEqual([6, 9]);
    expect(getColumnCandidates(11, 3, 12, GRID_STEP_BACKWARD, 2)).toEqual([5, 2]);
  });

  it('clamps a long step to the last or first row', () => {
    expect(getColumnCandidates(4, 3, 8, GRID_STEP_FORWARD, 10)).toEqual([7]);
    expect(getColumnCandidates(7, 3, 8, GRID_STEP_BACKWARD, 10)).toEqual([1]);
  });

  it('is empty when the cell is already in the edge row', () => {
    expect(getColumnCandidates(7, 3, 8, GRID_STEP_FORWARD, 1)).toEqual([]);
    expect(getColumnCandidates(6, 3, 8, GRID_STEP_FORWARD, 3)).toEqual([]);
    expect(getColumnCandidates(1, 3, 8, GRID_STEP_BACKWARD, 1)).toEqual([]);
  });
});

describe('findEnabledIndex', () => {
  const ids = ['a', 'b', 'c', 'd'];

  it('returns the first candidate whose id is enabled', () => {
    expect(findEnabledIndex([1, 2, 3], ids, new Set(['b']))).toBe(2);
  });

  it('returns null when every candidate is disabled or there is none', () => {
    expect(findEnabledIndex([1, 2], ids, new Set(['b', 'c']))).toBeNull();
    expect(findEnabledIndex([], ids, new Set())).toBeNull();
  });
});

describe('inferColumnCount', () => {
  it('counts the leading items that share the first top edge', () => {
    expect(inferColumnCount([0, 0, 0, 60, 60, 60, 120], 1)).toBe(3);
  });

  it('counts a single item when the next one is on another row', () => {
    expect(inferColumnCount([0, 60, 120], 1)).toBe(1);
  });

  it('counts every item of a single row', () => {
    expect(inferColumnCount([10, 10, 10, 10], 1)).toBe(4);
  });

  it('treats tops within the tolerance as the same row', () => {
    expect(inferColumnCount([0, 0.4, -0.5, 60], 1)).toBe(3);
    expect(inferColumnCount([0, 1.5, 60], 1)).toBe(1);
  });

  it('counts nothing when there are no tops', () => {
    expect(inferColumnCount([], 1)).toBe(0);
  });
});

describe('parseColumns', () => {
  it('accepts a whole number of at least one', () => {
    expect(parseColumns(1)).toBe(1);
    expect(parseColumns(4)).toBe(4);
  });

  it.each([undefined, 0, -3, 2.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects %s',
    (columns) => {
      expect(parseColumns(columns)).toBeNull();
    },
  );
});

describe('getRowPitch', () => {
  it('is the distance between the top edges of two rows', () => {
    expect(getRowPitch(0, 60, 50)).toBe(60);
  });

  it('falls back to the item height when a row top is unknown', () => {
    expect(getRowPitch(0, undefined, 50)).toBe(50);
    expect(getRowPitch(undefined, 60, 50)).toBe(50);
  });

  it('falls back to the item height when the second row is not below the first', () => {
    expect(getRowPitch(60, 60, 50)).toBe(50);
    expect(getRowPitch(60, 0, 50)).toBe(50);
  });
});

describe('getVisibleRowCount', () => {
  it('rounds down to whole rows', () => {
    expect(getVisibleRowCount(130, 60)).toBe(2);
    expect(getVisibleRowCount(120, 60)).toBe(2);
    expect(getVisibleRowCount(119, 60)).toBe(1);
  });

  it('never goes below the minimum', () => {
    expect(getVisibleRowCount(20, 60)).toBe(MIN_PAGE_ROWS);
    expect(getVisibleRowCount(0, 60)).toBe(MIN_PAGE_ROWS);
  });

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY])(
    'uses the minimum for a row pitch of %s',
    (pitch) => {
      expect(getVisibleRowCount(300, pitch)).toBe(MIN_PAGE_ROWS);
    },
  );

  it.each([Number.NaN, -5])(
    'uses the minimum for a container height of %s',
    (height) => {
      expect(getVisibleRowCount(height, 60)).toBe(MIN_PAGE_ROWS);
    },
  );
});

describe('toAriaIndices', () => {
  it('turns a zero-based position into one-based ARIA indices', () => {
    expect(toAriaIndices({ row: 0, column: 0 })).toEqual({
      'aria-rowindex': 1,
      'aria-colindex': 1,
    });
    expect(toAriaIndices({ row: 2, column: 1 })).toEqual({
      'aria-rowindex': 3,
      'aria-colindex': 2,
    });
  });
});
