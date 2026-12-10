import { MIN_COLUMNS, MIN_PAGE_ROWS } from './constants';
import type { GridAriaIndices, GridPosition, GridRowRange, GridStep } from './types';

/** The row and column of the item at `index` in a grid of `columns` columns. */
export function getGridPosition(index: number, columns: number): GridPosition {
  return { row: Math.floor(index / columns), column: index % columns };
}

/** The item index of a cell; the inverse of {@link getGridPosition}. */
export function getGridIndex({ row, column }: GridPosition, columns: number): number {
  return row * columns + column;
}

/** How many rows `count` items fill in `columns` columns. The last row can be shorter. */
export function getRowCount(count: number, columns: number): number {
  return Math.ceil(count / columns);
}

/** The first and last item index of `row`; a ragged last row ends at the last item. */
export function getRowRange(row: number, columns: number, count: number): GridRowRange {
  return {
    start: row * columns,
    end: Math.min((row + 1) * columns, count) - 1,
  };
}

/** The indexes from `start` to `end`, both included. Empty when `start` is past `end`. */
export function getIndexRange(start: number, end: number): number[] {
  return Array.from(
    { length: Math.max(end - start + 1, 0) },
    (_, offset) => start + offset,
  );
}

/**
 * The item indexes Left (`step` -1) or Right (`step` 1) can land on, nearest first. Without
 * `wrap` they stop at the row edge. With `wrap` they run on into the next or previous rows, up
 * to the last or first item of the grid.
 */
export function getRowCandidates(
  index: number,
  columns: number,
  count: number,
  step: GridStep,
  wrap: boolean,
): number[] {
  const { start, end } = getRowRange(
    getGridPosition(index, columns).row,
    columns,
    count,
  );
  if (step > 0) return getIndexRange(index + 1, wrap ? count - 1 : end);
  return getIndexRange(wrap ? 0 : start, index - 1).reverse();
}

/**
 * The item indexes Up (`step` -1) or Down (`step` 1) can land on, nearest first. The first one
 * is `rows` rows away, or in the edge row when the grid ends sooner; the rest follow in the same
 * direction up to the edge. They all stay in the column of `index`. A ragged last row uses its
 * last item for a column it does not have. Empty when `index` is already in the edge row.
 */
export function getColumnCandidates(
  index: number,
  columns: number,
  count: number,
  step: GridStep,
  rows: number,
): number[] {
  const { row, column } = getGridPosition(index, columns);
  const lastRow = getRowCount(count, columns) - 1;
  const firstRow = Math.min(Math.max(row + step * rows, 0), lastRow);
  if (firstRow === row) return [];
  const targetRows =
    step > 0 ? getIndexRange(firstRow, lastRow) : getIndexRange(0, firstRow).reverse();
  return targetRows.map((targetRow) =>
    Math.min(getGridIndex({ row: targetRow, column }, columns), count - 1),
  );
}

/** The first candidate whose id is not disabled, or `null` when there is none. */
export function findEnabledIndex(
  candidates: readonly number[],
  ids: readonly string[],
  disabled: ReadonlySet<string>,
): number | null {
  return (
    candidates.find((candidate) => {
      const id = ids[candidate];
      return id !== undefined && !disabled.has(id);
    }) ?? null
  );
}

/**
 * The number of leading top edges that match the first one, to within `tolerance`. That is the
 * number of items in the first row. Reads `tops` one by one and stops at the first row change,
 * so a lazy iterable only measures the first row. Returns 0 when there are no tops.
 */
export function inferColumnCount(tops: Iterable<number>, tolerance: number): number {
  let firstTop: number | undefined;
  let count = 0;
  for (const top of tops) {
    firstTop ??= top;
    if (Math.abs(top - firstTop) > tolerance) break;
    count += 1;
  }
  return count;
}

/** `columns` when it is a whole number of at least 1, otherwise `null`. */
export function parseColumns(columns: number | undefined): number | null {
  return columns !== undefined && Number.isInteger(columns) && columns >= MIN_COLUMNS
    ? columns
    : null;
}

/**
 * The distance between the top edges of two rows. Falls back to `fallback`, the height of one
 * item, when either top is unknown or the second row is not below the first.
 */
export function getRowPitch(
  firstRowTop: number | undefined,
  secondRowTop: number | undefined,
  fallback: number,
): number {
  if (firstRowTop === undefined || secondRowTop === undefined) return fallback;
  return secondRowTop > firstRowTop ? secondRowTop - firstRowTop : fallback;
}

/**
 * How many whole rows fit in the container, never fewer than {@link MIN_PAGE_ROWS}. A row
 * pitch or container height that is not a positive finite number gives the minimum.
 */
export function getVisibleRowCount(containerHeight: number, rowPitch: number): number {
  const rows = Math.floor(containerHeight / rowPitch);
  return Number.isFinite(rows) ? Math.max(rows, MIN_PAGE_ROWS) : MIN_PAGE_ROWS;
}

/** A zero-based position as the one-based ARIA row and column indices. */
export function toAriaIndices({ row, column }: GridPosition): GridAriaIndices {
  return { 'aria-rowindex': row + 1, 'aria-colindex': column + 1 };
}
