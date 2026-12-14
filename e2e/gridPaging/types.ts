import type { KeyboardKey } from '@keys/KeyboardKey';

/** One key press and the index of the item that must have focus after it. */
export interface PagingStep {
  key: KeyboardKey;
  /** An index into the story's items, in document order. */
  expected: number;
}

/** A grid clipped to a number of visible rows, and the walk through it. */
export interface PagingCase {
  /** How many whole rows the grid's box shows. */
  visibleRows: number;
  /** The key that moves from the first item to the one the walk starts on, if any. */
  start: PagingStep[];
  /** Page Down and Page Up presses, from the start item. */
  steps: PagingStep[];
}
