import { describe, expect, it } from 'vitest';
import { chunkRows } from './utils';

describe('chunkRows', () => {
  it('splits into full rows and one short last row', () => {
    expect(chunkRows([1, 2, 3, 4, 5, 6, 7, 8], 3)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7, 8],
    ]);
  });

  it('makes one full row when the list fits in it', () => {
    expect(chunkRows([1, 2], 3)).toEqual([[1, 2]]);
  });

  it('returns no rows for an empty list', () => {
    expect(chunkRows([], 3)).toEqual([]);
  });
});
