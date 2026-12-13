import type { KeynavLayout } from '@core/enums';
import type { KeyboardKey } from '@keys/KeyboardKey';

/**
 * The layouts that move focus along one axis: a column or a row.
 */
export type LinearLayout = KeynavLayout.Vertical | KeynavLayout.Horizontal;

/**
 * How far one arrow key press moves along the list: 1 for the next item, -1 for the previous one.
 */
export type LinearStep = 1 | -1;

/**
 * The two arrow keys that move along a linear layout.
 */
export interface LinearKeys {
  /** The key that moves to the next item. */
  next: KeyboardKey;
  /** The key that moves to the previous item. */
  previous: KeyboardKey;
}

/**
 * The collection state that {@link getLinearTargetId} reads.
 */
export interface LinearNavigationOptions {
  /** Every item id, in document order. */
  ids: readonly string[];
  /** Ids that keep their place but never receive focus. */
  disabled: ReadonlySet<string>;
  /** The id the key press starts from, or `null` when no item is current. */
  currentId: string | null;
  /** The layout. Anything other than a {@link LinearLayout} is not handled. */
  layout: KeynavLayout;
  /** Whether moving past the last item goes to the first, and the reverse. */
  wrap: boolean;
  /** Whether the collection reads right to left, which swaps the horizontal arrows. */
  rtl?: boolean;
}
