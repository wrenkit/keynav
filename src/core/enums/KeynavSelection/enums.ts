/**
 * How many items can be selected at once.
 */
export enum KeynavSelection {
  /** Nothing can be selected; only focus moves. */
  None = 'none',
  /** At most one item is selected. */
  Single = 'single',
  /** Any number of items can be selected. */
  Multiple = 'multiple',
}
