import type { MeasuredElement } from '@core/measure';

/**
 * How far one key press moves along a row or a column: 1 towards the end, -1 towards the start.
 */
export type GridStep = 1 | -1;

/**
 * Where a cell sits in the grid. Both numbers start at 0.
 */
export interface GridPosition {
  /** Zero-based row. */
  row: number;
  /** Zero-based column. */
  column: number;
}

/**
 * The first and last item index of one row.
 */
export interface GridRowRange {
  /** Index of the row's first item. */
  start: number;
  /** Index of the row's last item, which is the last item of the list for a ragged last row. */
  end: number;
}

/**
 * The row and column of one cell as ARIA attributes. Both start at 1. The keys are the
 * attribute names, so the object can be spread onto a cell.
 */
export interface GridAriaIndices {
  /** One-based row index. */
  'aria-rowindex': number;
  /** One-based column index. */
  'aria-colindex': number;
}

/**
 * What {@link resolveGridColumns} and {@link getGridAriaIndices} read.
 */
export interface GridMeasureOptions {
  /** Every item id, in document order. */
  ids: readonly string[];
  /** The `columns` option. When it is missing or not a whole number of at least 1, columns are inferred. */
  columns?: number;
  /**
   * The element registered for an id, if any. Boxes are read from these elements, so the
   * controller passes measured elements that serve each box from its cache.
   */
  getElement: (id: string) => MeasuredElement | undefined;
}

/**
 * The collection state that {@link getGridTargetId} reads.
 */
export interface GridNavigationOptions extends GridMeasureOptions {
  /** Ids that keep their place but never receive focus. */
  disabled: ReadonlySet<string>;
  /** The id the key press starts from, or `null` when no item is current. */
  currentId: string | null;
  /** Whether Left and Right continue into the next and previous row at a row edge. */
  wrap: boolean;
  /** The element that contains the items; its height sets the size of a Page Up or Page Down step. */
  container: MeasuredElement | null;
}
