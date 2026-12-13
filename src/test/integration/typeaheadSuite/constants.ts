import type { ListboxItem } from '../Listbox';

/** The typeahead pause the hook uses when `typeahead.timeoutMs` is not set, in milliseconds. */
export const DEFAULT_TYPEAHEAD_TIMEOUT_MS = 500;

/** A shorter pause, to test that the option is honored. */
export const SHORT_TYPEAHEAD_TIMEOUT_MS = 100;

/** Time past the end of a pause, in milliseconds. */
export const TIMEOUT_MARGIN_MS = 1;

/**
 * Divides a pause to get a wait well inside it. Fake time also moves with real time here, so a
 * wait right at the edge of the pause would not be exact.
 */
export const HALF = 2;

/** Names with a space inside, so a prefix can continue through the space bar. */
export const SPACED_ITEMS: ListboxItem[] = [
  { id: 'blood-orange', label: 'Blood orange' },
  { id: 'blue-berry', label: 'Blue berry' },
  { id: 'blue-plum', label: 'Blue plum' },
  { id: 'cherry', label: 'Cherry' },
];
