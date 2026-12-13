import { Direction } from '@core/enums';
import type { DirectionVector } from './types';

/** The part of a box's width or height at which its center sits. */
export const CENTER_RATIO = 0.5;

/** The part of the current item's size that makes the band, on each side of its center. */
export const BAND_SIZE_RATIO = 0.5;

/** The smallest `rowTolerance` that can be a band. */
export const MIN_ROW_TOLERANCE = 0;

/** A candidate is ahead only when its main distance is more than this. */
export const NO_DISTANCE = 0;

/** How each direction reads the screen. */
export const DIRECTION_VECTORS: Record<Direction, DirectionVector> = {
  [Direction.Up]: { horizontal: false, sign: -1 },
  [Direction.Down]: { horizontal: false, sign: 1 },
  [Direction.Left]: { horizontal: true, sign: -1 },
  [Direction.Right]: { horizontal: true, sign: 1 },
};

/** What each direction becomes in a right-to-left collection. */
export const RTL_DIRECTIONS: Record<Direction, Direction> = {
  [Direction.Up]: Direction.Up,
  [Direction.Down]: Direction.Down,
  [Direction.Left]: Direction.Right,
  [Direction.Right]: Direction.Left,
};
