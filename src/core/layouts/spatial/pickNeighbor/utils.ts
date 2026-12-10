import type { Direction } from '@core/enums';
import {
  BAND_SIZE_RATIO,
  CENTER_RATIO,
  DIRECTION_VECTORS,
  MIN_ROW_TOLERANCE,
  RTL_DIRECTIONS,
} from './constants';
import type { BoxCenter, Neighbor, SpatialBox, SpatialCandidate } from './types';

/** The center of a box. */
export function getCenter({ left, top, width, height }: SpatialBox): BoxCenter {
  return { x: left + width * CENTER_RATIO, y: top + height * CENTER_RATIO };
}

/** `direction`, with Left and Right swapped when `rtl` is on. */
export function flipDirectionForRtl(
  direction: Direction,
  rtl: boolean | undefined,
): Direction {
  return rtl ? RTL_DIRECTIONS[direction] : direction;
}

/** Whether `rowTolerance` is a finite number of at least 0, so it can replace the default band. */
export function isValidRowTolerance(
  rowTolerance: number | undefined,
): rowTolerance is number {
  return (
    rowTolerance !== undefined &&
    Number.isFinite(rowTolerance) &&
    rowTolerance >= MIN_ROW_TOLERANCE
  );
}

/**
 * How far a candidate's center can be from the current item's center, across the main axis,
 * and still be in the band: `rowTolerance` when it is valid, otherwise half the current item's
 * height for Left and Right and half its width for Up and Down.
 */
export function getBandRadius(
  current: SpatialBox,
  direction: Direction,
  rowTolerance?: number,
): number {
  if (isValidRowTolerance(rowTolerance)) return rowTolerance;
  const size = DIRECTION_VECTORS[direction].horizontal ? current.height : current.width;
  return size * BAND_SIZE_RATIO;
}

/**
 * Orders neighbors from best to worst: the smaller main distance first, then the smaller cross
 * distance, then the earlier document index. Negative when `a` is the better one.
 */
export function compareNeighbors(a: Neighbor, b: Neighbor): number {
  return a.main - b.main || a.cross - b.cross || a.index - b.index;
}

/**
 * Every candidate seen from the current item, in `direction` (already flipped for right to left):
 * how far its center is ahead along the main axis, which is negative for a candidate behind, and
 * how far off it is across the axis. Nothing is filtered, and the order is the order of
 * `candidates`, so `index` is document order.
 */
export function getNeighbors(
  current: SpatialBox,
  candidates: readonly SpatialCandidate[],
  direction: Direction,
): Neighbor[] {
  const { horizontal, sign } = DIRECTION_VECTORS[direction];
  const origin = getCenter(current);
  return candidates.map(({ id, box }, index) => {
    const center = getCenter(box);
    return {
      id,
      index,
      main: sign * (horizontal ? center.x - origin.x : center.y - origin.y),
      cross: Math.abs(horizontal ? center.y - origin.y : center.x - origin.x),
    };
  });
}
