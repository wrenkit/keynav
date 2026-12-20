import { KeynavLayout } from '@core/enums';
import { LINEAR_KEYS } from './constants';
import type { LinearKeys, LinearLayout, LinearStep } from './types';

/** Whether `layout` is a column or a row, the two layouts this unit handles. */
export function isLinearLayout(layout: KeynavLayout): layout is LinearLayout {
  return layout === KeynavLayout.Vertical || layout === KeynavLayout.Horizontal;
}

/**
 * The arrow keys that move to the next and the previous item. A horizontal layout that reads
 * right to left swaps them; a vertical layout never does.
 */
export function getLinearKeys(layout: LinearLayout, rtl = false): LinearKeys {
  const { next, previous } = LINEAR_KEYS[layout];
  return rtl && layout === KeynavLayout.Horizontal
    ? { next: previous, previous: next }
    : { next, previous };
}

/**
 * The first enabled id found by walking from `fromIndex` in the direction of `step`, starting
 * with the item next to `fromIndex`. With `wrap` the walk continues past either end and can
 * come back to `fromIndex`; without it the walk stops at the end and returns `null`.
 * `fromIndex` can lie outside the list, so `-1` with a step of 1 finds the first enabled id
 * and `ids.length` with a step of -1 finds the last. Returns `null` when no id qualifies.
 */
export function findEnabledId(
  ids: readonly string[],
  fromIndex: number,
  step: LinearStep,
  wrap: boolean,
  disabled: ReadonlySet<string>,
): string | null {
  for (let count = 1; count <= ids.length; count += 1) {
    const position = fromIndex + step * count;
    const id =
      ids[wrap ? ((position % ids.length) + ids.length) % ids.length : position];
    if (id === undefined) return null;
    if (!disabled.has(id)) return id;
  }
  return null;
}
