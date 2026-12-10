import { KeynavLayout } from '@core/enums';
import { getLinearTargetId } from '@core/layouts/linear';
import { EDGE_KEYS } from './constants';
import { pickNeighbor } from '../pickNeighbor';
import type { SpatialCandidate } from '../pickNeighbor';
import type { SpatialNavigationOptions } from './types';
import { getArrowDirection, pickWrapTarget } from './utils';

/**
 * Finds the item a key press moves to in a layout of items of uneven size, such as a masonry
 * wall, where an index would lie. It looks at where the items are on screen, not at their order.
 *
 * - The four arrows move to the neighbor `pickNeighbor` picks from the item boxes: the nearest
 *   item in that direction within the current item's row or column band, or the nearest in that
 *   direction when the band is empty. See `pickNeighbor` for the band, the pick and the
 *   fallback. `rowTolerance` sets the band and `rtl` swaps Left and Right.
 * - With `wrap`, an arrow with nothing ahead moves to the farthest item on the opposite edge of
 *   the same band, for example Right from the last tile of a row to the first tile of that row.
 *   When the band holds no other item the key is not handled.
 * - Home and End move to the first and last enabled item in document order, as in the linear
 *   layouts, whatever the boxes say and whether or not `wrap` or `rtl` is on.
 * - Disabled items, and items with no element, are never picked.
 * - Keys with Alt held, other keys, and arrows with no current item (or a current item with no
 *   element) are not handled.
 *
 * Returns the id to focus, or `null` when the key is not handled. A returned id is always a
 * handled key, so the host can call `preventDefault`. The function only reads its arguments and
 * the item boxes. It does not move focus.
 */
export function getSpatialTargetId(
  event: KeyboardEvent,
  options: SpatialNavigationOptions,
): string | null {
  const { ids, disabled, currentId, wrap, rtl, rowTolerance, getElement } = options;
  if (event.altKey) return null;
  if (EDGE_KEYS.includes(event.key)) {
    return getLinearTargetId(event, {
      ids,
      disabled,
      currentId,
      wrap,
      layout: KeynavLayout.Vertical,
    });
  }

  const direction = getArrowDirection(event.key);
  const current = currentId === null ? undefined : getElement(currentId);
  if (direction === undefined || current === undefined) return null;

  const candidates = ids.flatMap((id): SpatialCandidate[] => {
    const element = id === currentId || disabled.has(id) ? undefined : getElement(id);
    return element ? [{ id, box: element.getBoundingClientRect() }] : [];
  });
  const pick = {
    current: current.getBoundingClientRect(),
    candidates,
    direction,
    rowTolerance,
    rtl,
  };
  return pickNeighbor(pick) ?? (wrap ? pickWrapTarget(pick) : null);
}
