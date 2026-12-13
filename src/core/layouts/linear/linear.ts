import {
  LINEAR_FIRST_KEY,
  LINEAR_LAST_KEY,
  LINEAR_STEP_NEXT,
  LINEAR_STEP_PREVIOUS,
} from './constants';
import type { LinearNavigationOptions } from './types';
import { findEnabledId, getLinearKeys, isLinearLayout } from './utils';

/**
 * Finds the item a key press moves to in a vertical or horizontal list, following the
 * WAI-ARIA Authoring Practices listbox pattern.
 *
 * - Vertical: ArrowDown moves to the next item and ArrowUp to the previous one.
 * - Horizontal: ArrowRight moves to the next item and ArrowLeft to the previous one. Right to
 *   left (`rtl`) swaps the two, so ArrowLeft moves to the next item.
 * - Home moves to the first enabled item and End to the last, whatever `wrap` and `rtl` say.
 * - Disabled items are skipped in every direction.
 * - With `wrap`, moving past the last enabled item goes to the first and the reverse. Without
 *   it the key stops at the edge and is not handled, so the page can scroll.
 *
 * Returns the id to focus, or `null` when the key is not handled: another key, the arrows of
 * the other axis, any key with Alt held, a layout that is not vertical or horizontal, no item to
 * go to, or an arrow key with no current item in the list. A returned id is always a handled
 * key, so the host can call `preventDefault`. It can equal `currentId`, for example for Home on
 * the first item or for a single item list with `wrap`.
 *
 * The function only reads its arguments. It does not move focus.
 */
export function getLinearTargetId(
  event: KeyboardEvent,
  options: LinearNavigationOptions,
): string | null {
  const { ids, disabled, currentId, layout, wrap, rtl } = options;
  if (event.altKey || !isLinearLayout(layout)) return null;

  if (event.key === LINEAR_FIRST_KEY) {
    return findEnabledId(ids, -1, LINEAR_STEP_NEXT, false, disabled);
  }
  if (event.key === LINEAR_LAST_KEY) {
    return findEnabledId(ids, ids.length, LINEAR_STEP_PREVIOUS, false, disabled);
  }

  const currentIndex = currentId === null ? -1 : ids.indexOf(currentId);
  if (currentIndex === -1) return null;

  const keys = getLinearKeys(layout, rtl);
  if (event.key === keys.next) {
    return findEnabledId(ids, currentIndex, LINEAR_STEP_NEXT, wrap, disabled);
  }
  if (event.key === keys.previous) {
    return findEnabledId(ids, currentIndex, LINEAR_STEP_PREVIOUS, wrap, disabled);
  }
  return null;
}
