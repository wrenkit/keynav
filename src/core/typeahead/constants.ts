/**
 * How long a pause, in milliseconds, empties the typed prefix when the caller does not set
 * `timeoutMs`. This is a chosen default, not a figure from the WAI-ARIA Authoring Practices.
 */
export const DEFAULT_TYPEAHEAD_TIMEOUT_MS = 500;

/** The `KeyboardEvent.key` value of a printable character is exactly one character long. */
export const PRINTABLE_KEY_LENGTH = 1;

/** The `KeyboardEvent.key` value of the space bar. */
export const SPACE_CHARACTER = ' ';

/** The number of items a search steps past the focused one before it checks the next. */
export const SEARCH_STEP = 1;
