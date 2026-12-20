import { KeyboardKey } from '@keys/KeyboardKey';
import type { GridStep } from './types';

/** Step towards the end of a row or a column. */
export const GRID_STEP_FORWARD: GridStep = 1;

/** Step towards the start of a row or a column. */
export const GRID_STEP_BACKWARD: GridStep = -1;

/** How many rows an arrow key moves. */
export const ARROW_ROWS = 1;

/** The fewest rows a Page Up or Page Down moves, even when less than one row is visible. */
export const MIN_PAGE_ROWS = 1;

/** The fewest columns a grid can have. */
export const MIN_COLUMNS = 1;

/** Columns used when the `columns` option is not set and no item has been measured yet. */
export const FALLBACK_COLUMNS = MIN_COLUMNS;

/**
 * How far apart, in pixels, two top edges can be and still count as the same row. It absorbs
 * sub-pixel rounding when columns are inferred from measured boxes.
 */
export const ROW_TOP_TOLERANCE_PX = 1;

/** The size used when an element to measure is not registered. */
export const UNKNOWN_SIZE = 0;

/** The key that goes to the first cell of the row, or of the grid with Ctrl or Cmd. */
export const GRID_FIRST_KEY: KeyboardKey = KeyboardKey.Home;

/** The key that goes to the last cell of the row, or of the grid with Ctrl or Cmd. */
export const GRID_LAST_KEY: KeyboardKey = KeyboardKey.End;

/** Every key the grid layout handles, as `KeyboardEvent.key` values. */
export const GRID_KEYS: string[] = [
  KeyboardKey.ArrowUp,
  KeyboardKey.ArrowDown,
  KeyboardKey.ArrowLeft,
  KeyboardKey.ArrowRight,
  KeyboardKey.Home,
  KeyboardKey.End,
  KeyboardKey.PageUp,
  KeyboardKey.PageDown,
];
