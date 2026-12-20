import type { Direction } from '@core/enums';
import { ARROW_DIRECTIONS, NO_DISTANCE, OPPOSITE_DIRECTIONS } from './constants';
import { flipDirectionForRtl, getBandRadius, getNeighbors } from '../pickNeighbor';
import type { Neighbor, PickNeighborOptions } from '../pickNeighbor';

/** The direction an arrow key asks for, or `undefined` for any other key. */
export function getArrowDirection(key: string): Direction | undefined {
  return ARROW_DIRECTIONS.get(key);
}

/**
 * Orders neighbors, measured back along a wrap, from the one to prefer: the larger distance
 * first (the farthest), then the smaller cross distance, then the earlier document index.
 * Negative when `a` is the one to prefer.
 */
export function compareFarthest(a: Neighbor, b: Neighbor): number {
  return b.main - a.main || a.cross - b.cross || a.index - b.index;
}

/**
 * Where a wrap lands: the farthest candidate behind the current item that lies in the same band
 * as for {@link pickNeighbor}, that is the farthest item on the opposite edge of the row (or
 * column). Distance is along the main axis; cross distance and then document order break a tie.
 * Candidates level with the current item along the axis are not behind. `null` when the band
 * holds no candidate behind. `rtl` swaps Left and Right as it does for the pick.
 */
export function pickWrapTarget({
  current,
  candidates,
  direction,
  rowTolerance,
  rtl,
}: PickNeighborOptions): string | null {
  const effective = flipDirectionForRtl(direction, rtl);
  const radius = getBandRadius(current, effective, rowTolerance);
  const farthest = getNeighbors(current, candidates, OPPOSITE_DIRECTIONS[effective])
    .filter(({ main, cross }) => main > NO_DISTANCE && cross <= radius)
    .sort(compareFarthest)[0];
  return farthest?.id ?? null;
}
