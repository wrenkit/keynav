import { Direction } from '@core/enums';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import type { SpatialBox, SpatialCandidate } from './types';

/**
 * A named set of boxes in document order, plus what every arrow does from every item.
 */
export interface BoxLayout {
  /** Item ids in document order. */
  ids: string[];
  /** The box of each id. */
  boxes: FixtureBoxes;
  /** For each direction, the id each item moves to, or `null` when nothing lies that way. */
  results: Record<Direction, Record<string, string | null>>;
}

/**
 * One pick with its inputs written out, for cases that do not need a whole layout.
 */
export interface NeighborCase {
  /** What the case shows. */
  name: string;
  /** The box focus is on. */
  current: SpatialBox;
  /** The boxes to choose from, in document order. */
  candidates: SpatialCandidate[];
  /** The arrow pressed. */
  direction: Direction;
  /** The `rowTolerance` option, when the case sets one. */
  rowTolerance?: number;
  /** The `rtl` option, when the case sets one. */
  rtl?: boolean;
  /** The id that should be picked, or `null`. */
  expected: string | null;
}

const CELL_WIDTH = 100;
const CELL_HEIGHT = 50;
const COLUMN_PITCH = 110;
const ROW_PITCH = 60;

/** The box of the cell at `row` and `column` of the 3-column test grids. */
function cell(row: number, column: number): SpatialBox {
  return {
    left: column * COLUMN_PITCH,
    top: row * ROW_PITCH,
    width: CELL_WIDTH,
    height: CELL_HEIGHT,
  };
}

/**
 * Nine equal cells in 3 rows of 3, ids 1 to 9 in reading order:
 *
 * ```
 * 1 2 3
 * 4 5 6
 * 7 8 9
 * ```
 */
export const EVEN_GRID: BoxLayout = {
  ids: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
  boxes: {
    '1': cell(0, 0),
    '2': cell(0, 1),
    '3': cell(0, 2),
    '4': cell(1, 0),
    '5': cell(1, 1),
    '6': cell(1, 2),
    '7': cell(2, 0),
    '8': cell(2, 1),
    '9': cell(2, 2),
  },
  results: {
    [Direction.Right]: {
      '1': '2',
      '2': '3',
      '3': null,
      '4': '5',
      '5': '6',
      '6': null,
      '7': '8',
      '8': '9',
      '9': null,
    },
    [Direction.Left]: {
      '1': null,
      '2': '1',
      '3': '2',
      '4': null,
      '5': '4',
      '6': '5',
      '7': null,
      '8': '7',
      '9': '8',
    },
    [Direction.Down]: {
      '1': '4',
      '2': '5',
      '3': '6',
      '4': '7',
      '5': '8',
      '6': '9',
      '7': null,
      '8': null,
      '9': null,
    },
    [Direction.Up]: {
      '1': null,
      '2': null,
      '3': null,
      '4': '1',
      '5': '2',
      '6': '3',
      '7': '4',
      '8': '5',
      '9': '6',
    },
  },
};

/**
 * Eight cells in 3 columns, so the last row is short:
 *
 * ```
 * 1 2 3
 * 4 5 6
 * 7 8
 * ```
 *
 * Nothing sits below 6, so Down from 6 reaches the nearest item of the last row through the
 * fallback. Nothing sits in the row of 8 to its right either, so Right from 8 reaches 6, the
 * nearest item to its right, through the fallback too.
 */
export const RAGGED_GRID: BoxLayout = {
  ids: ['1', '2', '3', '4', '5', '6', '7', '8'],
  boxes: {
    '1': cell(0, 0),
    '2': cell(0, 1),
    '3': cell(0, 2),
    '4': cell(1, 0),
    '5': cell(1, 1),
    '6': cell(1, 2),
    '7': cell(2, 0),
    '8': cell(2, 1),
  },
  results: {
    [Direction.Right]: {
      '1': '2',
      '2': '3',
      '3': null,
      '4': '5',
      '5': '6',
      '6': null,
      '7': '8',
      '8': '6',
    },
    [Direction.Left]: {
      '1': null,
      '2': '1',
      '3': '2',
      '4': null,
      '5': '4',
      '6': '5',
      '7': null,
      '8': '7',
    },
    [Direction.Down]: {
      '1': '4',
      '2': '5',
      '3': '6',
      '4': '7',
      '5': '8',
      '6': '8',
      '7': null,
      '8': null,
    },
    [Direction.Up]: {
      '1': null,
      '2': null,
      '3': null,
      '4': '1',
      '5': '2',
      '6': '3',
      '7': '4',
      '8': '5',
    },
  },
};

/**
 * Three columns of tiles with uneven heights, as in a masonry wall. Column A is at x 0, B at
 * 110 and C at 220, all 100 wide. A1 is tall, and the document order is the order the tiles
 * were placed in:
 *
 * ```
 * A1 (0-200)   B1 (0-60)    C1 (0-120)
 *              B2 (70-160)
 *              C2 (130-180)
 * A2 (210-290) B3 (170-290) C3 (190-290)
 * ```
 *
 * The centers sit at A1 100, A2 250, B1 30, B2 115, B3 230, C1 60, C2 155 and C3 240.
 */
export const MASONRY: BoxLayout = {
  ids: ['A1', 'B1', 'C1', 'B2', 'C2', 'B3', 'C3', 'A2'],
  boxes: {
    A1: { left: 0, top: 0, width: 100, height: 200 },
    A2: { left: 0, top: 210, width: 100, height: 80 },
    B1: { left: 110, top: 0, width: 100, height: 60 },
    B2: { left: 110, top: 70, width: 100, height: 90 },
    B3: { left: 110, top: 170, width: 100, height: 120 },
    C1: { left: 220, top: 0, width: 100, height: 120 },
    C2: { left: 220, top: 130, width: 100, height: 50 },
    C3: { left: 220, top: 190, width: 100, height: 100 },
  },
  results: {
    // A1 reaches B2: B1 and B2 are in its band, and B2's center is closer to its own.
    [Direction.Right]: {
      A1: 'B2',
      A2: 'B3',
      B1: 'C1',
      B2: 'C2',
      B3: 'C3',
      C1: null,
      C2: null,
      C3: null,
    },
    // C2 is short and has nothing in its band, so it reaches B2 through the fallback.
    [Direction.Left]: {
      A1: null,
      A2: null,
      B1: 'A1',
      B2: 'A1',
      B3: 'A2',
      C1: 'B1',
      C2: 'B2',
      C3: 'B3',
    },
    // B3 and C3 end their columns, so with nothing in the band they reach the nearest lower
    // center in another column through the fallback. A2 has nothing lower at all.
    [Direction.Down]: {
      A1: 'A2',
      A2: null,
      B1: 'B2',
      B2: 'B3',
      B3: 'C3',
      C1: 'C2',
      C2: 'C3',
      C3: 'A2',
    },
    // The mirror of Down: A1 and C1 have nothing above them in their column, so the fallback
    // takes the nearest higher center. B1 has nothing higher at all.
    [Direction.Up]: {
      A1: 'C1',
      A2: 'A1',
      B1: null,
      B2: 'B1',
      B3: 'B2',
      C1: 'B1',
      C2: 'C1',
      C3: 'C2',
    },
  },
};

/**
 * A short tile next to a tall one that starts lower, so neither center lies in the other's band:
 *
 * ```
 * S (0-40)    T (60-260)
 * ```
 */
export const SHORT_TILE: BoxLayout = {
  ids: ['S', 'T'],
  boxes: {
    S: { left: 0, top: 0, width: 100, height: 40 },
    T: { left: 110, top: 60, width: 100, height: 200 },
  },
  results: {
    [Direction.Right]: { S: 'T', T: null },
    [Direction.Left]: { S: null, T: 'S' },
    [Direction.Down]: { S: 'T', T: null },
    [Direction.Up]: { S: null, T: 'S' },
  },
};

const WIDE_TILE_HEIGHT = 40;
const TIE_CURRENT: SpatialBox = {
  left: 0,
  top: 50,
  width: 100,
  height: WIDE_TILE_HEIGHT,
};

/** A box in the column right of {@link TIE_CURRENT} whose top edge is at `top`. */
function rightOf(top: number, left = 110): SpatialBox {
  return { left, top, width: 100, height: WIDE_TILE_HEIGHT };
}

/** The box of the current item in the vertical cases: 100 wide at x 50. */
const TIE_CURRENT_VERTICAL: SpatialBox = { left: 50, top: 0, width: 40, height: 100 };

/** A box below {@link TIE_CURRENT_VERTICAL} whose left edge is at `left`. */
function below(left: number, top = 110): SpatialBox {
  return { left, top, width: 40, height: 100 };
}

/**
 * Tie-breaks: the main axis first, then the cross axis, then document order. The current
 * item's center is at y 70 (horizontal cases) or x 70 (vertical cases).
 */
export const TIE_CASES: NeighborCase[] = [
  {
    name: 'the nearer item on the main axis beats one that is better centered',
    current: TIE_CURRENT,
    candidates: [
      { id: 'near', box: rightOf(55) },
      { id: 'far', box: rightOf(50, 210) },
    ],
    direction: Direction.Right,
    expected: 'near',
  },
  {
    name: 'equal main distance goes to the item closer on the cross axis (first listed loses)',
    current: TIE_CURRENT,
    candidates: [
      { id: 'off', box: rightOf(35) },
      { id: 'closer', box: rightOf(55) },
    ],
    direction: Direction.Right,
    expected: 'closer',
  },
  {
    name: 'equal main distance goes to the item closer on the cross axis (first listed wins)',
    current: TIE_CURRENT,
    candidates: [
      { id: 'closer', box: rightOf(55) },
      { id: 'off', box: rightOf(35) },
    ],
    direction: Direction.Right,
    expected: 'closer',
  },
  {
    name: 'an exact tie goes to the first item in document order (above listed first)',
    current: TIE_CURRENT,
    candidates: [
      { id: 'above', box: rightOf(35) },
      { id: 'below', box: rightOf(65) },
    ],
    direction: Direction.Right,
    expected: 'above',
  },
  {
    name: 'an exact tie goes to the first item in document order (below listed first)',
    current: TIE_CURRENT,
    candidates: [
      { id: 'below', box: rightOf(65) },
      { id: 'above', box: rightOf(35) },
    ],
    direction: Direction.Right,
    expected: 'below',
  },
  {
    name: 'an exact tie going down goes to the first item in document order',
    current: TIE_CURRENT_VERTICAL,
    candidates: [
      { id: 'listedFirst', box: below(65) },
      { id: 'listedSecond', box: below(35) },
    ],
    direction: Direction.Down,
    expected: 'listedFirst',
  },
  {
    name: 'a candidate on the same spot as the current item is not ahead',
    current: TIE_CURRENT,
    candidates: [
      { id: 'self', box: TIE_CURRENT },
      { id: 'next', box: rightOf(50) },
    ],
    direction: Direction.Right,
    expected: 'next',
  },
];

const ROW_TOLERANCE_CURRENT: SpatialBox = { left: 0, top: 0, width: 100, height: 40 };
const COLUMN_TOLERANCE_CURRENT: SpatialBox = {
  left: 0,
  top: 0,
  width: 40,
  height: 100,
};

/**
 * The band is half the current item's size unless `rowTolerance` replaces it. The current item
 * is 40 tall (center y 20) or 40 wide (center x 20), so the default band is 20 px each way.
 * `near` is 30 px off-center and `far` is centered but twice as far away on the main axis.
 */
export const ROW_TOLERANCE_CASES: NeighborCase[] = [
  {
    name: 'by default a centered far item is in the band and the near item is not',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 30, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    expected: 'far',
  },
  {
    name: 'a larger rowTolerance brings the near item into the band',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 30, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    rowTolerance: 30,
    expected: 'near',
  },
  {
    name: 'a rowTolerance just short of the offset keeps the near item out',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 30, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    rowTolerance: 29,
    expected: 'far',
  },
  {
    name: 'a smaller rowTolerance than the default takes an item out of the band',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 15, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    rowTolerance: 5,
    expected: 'far',
  },
  {
    name: 'a rowTolerance of 0 only accepts exactly the same center',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 1, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    rowTolerance: 0,
    expected: 'far',
  },
  {
    name: 'rowTolerance also sets the column band for Up and Down',
    current: COLUMN_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 30, top: 110, width: 40, height: 100 } },
      { id: 'far', box: { left: 0, top: 220, width: 40, height: 100 } },
    ],
    direction: Direction.Down,
    rowTolerance: 30,
    expected: 'near',
  },
  {
    name: 'without rowTolerance the column band is half the current width',
    current: COLUMN_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 30, top: 110, width: 40, height: 100 } },
      { id: 'far', box: { left: 0, top: 220, width: 40, height: 100 } },
    ],
    direction: Direction.Down,
    expected: 'far',
  },
  {
    name: 'a rowTolerance that is not a finite number of at least 0 is ignored',
    current: ROW_TOLERANCE_CURRENT,
    candidates: [
      { id: 'near', box: { left: 110, top: 30, width: 100, height: 40 } },
      { id: 'far', box: { left: 220, top: 0, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    rowTolerance: -10,
    expected: 'far',
  },
];

/**
 * Cases where nothing can be picked.
 */
export const EMPTY_CASES: NeighborCase[] = [
  {
    name: 'there are no candidates',
    current: TIE_CURRENT,
    candidates: [],
    direction: Direction.Right,
    expected: null,
  },
  {
    name: 'every candidate lies the other way',
    current: TIE_CURRENT,
    candidates: [
      { id: 'behind', box: { left: -110, top: 50, width: 100, height: 40 } },
    ],
    direction: Direction.Right,
    expected: null,
  },
  {
    name: 'the only candidate is at the same height, neither ahead nor behind going down',
    current: TIE_CURRENT,
    candidates: [{ id: 'beside', box: rightOf(50) }],
    direction: Direction.Down,
    expected: null,
  },
  {
    name: 'the only candidate is the current item itself',
    current: TIE_CURRENT,
    candidates: [{ id: 'self', box: TIE_CURRENT }],
    direction: Direction.Right,
    expected: null,
  },
];
