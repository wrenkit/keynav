import { DIRECTION_VECTORS, NO_DISTANCE } from './constants';
import type { Neighbor, PickNeighborOptions } from './types';
import {
  compareNeighbors,
  flipDirectionForRtl,
  getBandRadius,
  getCenter,
} from './utils';

/**
 * Picks the item an arrow key moves focus to, from the boxes alone, for uneven and masonry
 * layouts where an index would lie. It reads only its argument: no DOM, no state, no I/O. It
 * returns the id of the item to focus, or `null` when no candidate lies in that direction.
 *
 * Everything is judged by item **centers**, in three steps:
 *
 * 1. **Band.** Only candidates whose center lies ahead of the current item's center, in the
 *    arrow's direction, count. Among them, the band holds those whose center is also close to the
 *    current item's center across the main axis: within half the current item's height for Left
 *    and Right, or half its width for Up and Down (the edge of the band is inside it). The
 *    `rowTolerance` option replaces that half-size with a distance in pixels. The band keeps the
 *    pick in the current row (or column), so a tile in the next row is not chosen just because it
 *    is nearer.
 * 2. **Pick.** From the band, take the candidate nearest along the main axis. Cross-axis
 *    distance breaks a tie in that distance, and when that is tied too, the candidate that comes
 *    first in `candidates` (document order) wins.
 * 3. **Fallback.** When the band is empty, take the nearest candidate in that direction from all
 *    that lie ahead, by main axis and then cross axis as above. A short tile whose band holds
 *    nothing can still reach a taller neighbor this way. A side effect is that an item at the end
 *    of its row or column can reach one in the next row or column when nothing lies in its own.
 *
 * `rtl` swaps Left and Right before any of this, so with `rtl` on, Left means "towards larger x"
 * as Right does without it. Up and Down are unchanged.
 *
 * The caller decides what can be focused: leave out the current item and any disabled item.
 * Wrap and Home and End are not handled here.
 *
 * @example
 * ```ts
 * const id = pickNeighbor({
 *   current: boxes.a,
 *   candidates: [{ id: 'b', box: boxes.b }, { id: 'c', box: boxes.c }],
 *   direction: Direction.Right,
 * });
 * ```
 */
export function pickNeighbor({
  current,
  candidates,
  direction,
  rowTolerance,
  rtl,
}: PickNeighborOptions): string | null {
  const effective = flipDirectionForRtl(direction, rtl);
  const { horizontal, sign } = DIRECTION_VECTORS[effective];
  const origin = getCenter(current);
  const radius = getBandRadius(current, effective, rowTolerance);

  const ahead = candidates
    .map(({ id, box }, index): Neighbor => {
      const center = getCenter(box);
      return {
        id,
        index,
        main: sign * (horizontal ? center.x - origin.x : center.y - origin.y),
        cross: Math.abs(horizontal ? center.y - origin.y : center.x - origin.x),
      };
    })
    .filter(({ main }) => main > NO_DISTANCE);

  const band = ahead.filter(({ cross }) => cross <= radius);
  const pool = band.length > 0 ? band : ahead;
  const nearest = pool.reduce<Neighbor | null>(
    (best, neighbor) =>
      best === null || compareNeighbors(neighbor, best) < 0 ? neighbor : best,
    null,
  );
  return nearest?.id ?? null;
}
