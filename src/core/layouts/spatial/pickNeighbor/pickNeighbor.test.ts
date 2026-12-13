import { describe, expect, it } from 'vitest';
import { Direction } from '@core/enums';
import {
  EMPTY_CASES,
  EVEN_GRID,
  MASONRY,
  RAGGED_GRID,
  ROW_TOLERANCE_CASES,
  SHORT_TILE,
  TIE_CASES,
} from './pickNeighbor.fixtures';
import type { BoxLayout, NeighborCase } from './pickNeighbor.fixtures';
import { pickNeighbor } from './pickNeighbor';
import type { SpatialCandidate } from './types';

const DIRECTIONS: Direction[] = [
  Direction.Up,
  Direction.Down,
  Direction.Left,
  Direction.Right,
];

const LAYOUTS: Array<[string, BoxLayout]> = [
  ['even 3x3 grid', EVEN_GRID],
  ['grid with a ragged last row', RAGGED_GRID],
  ['masonry', MASONRY],
  ['short tile beside a tall one', SHORT_TILE],
];

/** Every id of the layout except `from` and the ids the caller leaves out, in document order. */
function candidatesFor(
  layout: BoxLayout,
  from: string,
  excluded: readonly string[] = [],
): SpatialCandidate[] {
  return layout.ids
    .filter((id) => id !== from && !excluded.includes(id))
    .map((id) => ({ id, box: layout.boxes[id] }));
}

function pickFrom(
  layout: BoxLayout,
  from: string,
  direction: Direction,
  extra: { excluded?: readonly string[]; rtl?: boolean; rowTolerance?: number } = {},
) {
  return pickNeighbor({
    current: layout.boxes[from],
    candidates: candidatesFor(layout, from, extra.excluded),
    direction,
    rtl: extra.rtl,
    rowTolerance: extra.rowTolerance,
  });
}

function pickCase({ current, candidates, direction, rowTolerance, rtl }: NeighborCase) {
  return pickNeighbor({ current, candidates, direction, rowTolerance, rtl });
}

describe('fixtures', () => {
  it.each(LAYOUTS)(
    '%s lists a result for every id and every direction',
    (_, layout) => {
      DIRECTIONS.forEach((direction) => {
        expect(Object.keys(layout.results[direction]).sort()).toEqual(
          [...layout.ids].sort(),
        );
      });
      expect(Object.keys(layout.boxes).sort()).toEqual([...layout.ids].sort());
    },
  );
});

describe.each(LAYOUTS)('pickNeighbor in the %s', (_, layout) => {
  const rows = DIRECTIONS.flatMap((direction) =>
    layout.ids.map((id): [Direction, string, string | null] => [
      direction,
      id,
      layout.results[direction][id],
    ]),
  );

  it.each(rows)('%s from %s picks %s', (direction, from, expected) => {
    expect(pickFrom(layout, from, direction)).toBe(expected);
  });

  it.each(rows)(
    'mirrors Left and Right when rtl is on: %s from %s',
    (direction, from) => {
      const mirrored: Record<Direction, Direction> = {
        [Direction.Left]: Direction.Right,
        [Direction.Right]: Direction.Left,
        [Direction.Up]: Direction.Up,
        [Direction.Down]: Direction.Down,
      };
      expect(pickFrom(layout, from, direction, { rtl: true })).toBe(
        layout.results[mirrored[direction]][from],
      );
    },
  );

  it('gives the same answer when rtl is off or left out', () => {
    layout.ids.forEach((id) => {
      DIRECTIONS.forEach((direction) => {
        expect(pickFrom(layout, id, direction, { rtl: false })).toBe(
          pickFrom(layout, id, direction),
        );
      });
    });
  });
});

describe('the band', () => {
  it('prefers an item in the band over a nearer one outside it', () => {
    expect(pickFrom(MASONRY, 'A1', Direction.Right)).toBe('B2');
    expect(pickFrom(MASONRY, 'A2', Direction.Right)).toBe('B3');
  });

  it('counts an item exactly at the edge of the band as inside it', () => {
    expect(pickFrom(MASONRY, 'B1', Direction.Right)).toBe('C1');
  });

  it('uses the half height of the current item for Left and Right', () => {
    const tall = pickFrom(MASONRY, 'C1', Direction.Left);
    const short = pickFrom(MASONRY, 'C2', Direction.Left);
    expect(tall).toBe('B1');
    expect(short).toBe('B2');
  });
});

describe('the fallback', () => {
  it('lets a short tile with an empty band reach the taller neighbor', () => {
    expect(pickFrom(SHORT_TILE, 'S', Direction.Right)).toBe('T');
    expect(pickFrom(SHORT_TILE, 'T', Direction.Left)).toBe('S');
  });

  it('picks the nearest item on the main axis, then on the cross axis', () => {
    expect(pickFrom(MASONRY, 'C2', Direction.Left)).toBe('B2');
    expect(pickFrom(RAGGED_GRID, '6', Direction.Down)).toBe('8');
  });

  it('is not used while the band has an item', () => {
    expect(pickFrom(RAGGED_GRID, '5', Direction.Down)).toBe('8');
    expect(pickFrom(RAGGED_GRID, '4', Direction.Down)).toBe('7');
  });
});

describe('items the caller leaves out', () => {
  it('skips an excluded item in the same row', () => {
    expect(pickFrom(RAGGED_GRID, '4', Direction.Right, { excluded: ['5'] })).toBe('6');
  });

  it('skips an excluded item in the same column', () => {
    expect(pickFrom(RAGGED_GRID, '2', Direction.Down, { excluded: ['5'] })).toBe('8');
  });

  it('returns null when every item ahead is excluded', () => {
    expect(
      pickFrom(RAGGED_GRID, '5', Direction.Right, { excluded: ['3', '6'] }),
    ).toBeNull();
    expect(pickFrom(RAGGED_GRID, '7', Direction.Left, { excluded: ['8'] })).toBeNull();
  });

  it('reaches another row through the fallback when the rest of its row is excluded', () => {
    expect(pickFrom(RAGGED_GRID, '4', Direction.Right, { excluded: ['5', '6'] })).toBe(
      '2',
    );
  });

  it('falls back sideways when the whole column ahead is excluded, document order breaking the tie', () => {
    expect(pickFrom(RAGGED_GRID, '2', Direction.Down, { excluded: ['5', '8'] })).toBe(
      '4',
    );
  });

  it('never picks an excluded item, even when it is the nearest', () => {
    expect(pickFrom(EVEN_GRID, '5', Direction.Right, { excluded: ['6'] })).toBe('3');
  });
});

describe.each([
  ['tie-breaks', TIE_CASES],
  ['rowTolerance', ROW_TOLERANCE_CASES],
  ['an empty direction', EMPTY_CASES],
])('%s', (_, cases) => {
  it.each(cases.map((testCase): [string, NeighborCase] => [testCase.name, testCase]))(
    '%s',
    (_name, testCase) => {
      expect(pickCase(testCase)).toBe(testCase.expected);
    },
  );
});

describe('rowTolerance that cannot be a band', () => {
  const base = ROW_TOLERANCE_CASES.find(
    (testCase) => testCase.rowTolerance === -10,
  ) as NeighborCase;

  it.each([-10, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'ignores %s and uses half the item size',
    (rowTolerance) => {
      expect(pickCase({ ...base, rowTolerance })).toBe('far');
    },
  );
});

describe('rtl with the cases', () => {
  it('flips Left and Right but not Up and Down', () => {
    const rightCase = TIE_CASES[0];
    expect(pickCase({ ...rightCase, direction: Direction.Left, rtl: true })).toBe(
      rightCase.expected,
    );
    expect(
      pickCase({ ...rightCase, direction: Direction.Right, rtl: true }),
    ).toBeNull();
  });
});

describe('pickNeighbor as a pure function', () => {
  it('does not change its input', () => {
    const current = Object.freeze({ ...MASONRY.boxes.A1 });
    const candidates = Object.freeze(
      MASONRY.ids
        .filter((id) => id !== 'A1')
        .map((id) =>
          Object.freeze({ id, box: Object.freeze({ ...MASONRY.boxes[id] }) }),
        ),
    );
    const before = JSON.stringify({ current, candidates });

    expect(pickNeighbor({ current, candidates, direction: Direction.Right })).toBe(
      'B2',
    );

    expect(JSON.stringify({ current, candidates })).toBe(before);
  });

  it('gives the same answer every time for the same input', () => {
    const answers = Array.from({ length: 3 }, () =>
      pickFrom(MASONRY, 'A1', Direction.Right),
    );
    expect(new Set(answers)).toEqual(new Set(['B2']));
  });

  it('accepts a read-only list of candidates', () => {
    const readOnly: readonly SpatialCandidate[] = candidatesFor(EVEN_GRID, '5');
    expect(
      pickNeighbor({
        current: EVEN_GRID.boxes['5'],
        candidates: readOnly,
        direction: Direction.Down,
      }),
    ).toBe('8');
  });
});
