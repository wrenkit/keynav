import { KeyboardKey } from '@keys/KeyboardKey';
import {
  ARROW_ROWS,
  FALLBACK_COLUMNS,
  GRID_FIRST_KEY,
  GRID_KEYS,
  GRID_LAST_KEY,
  GRID_STEP_BACKWARD,
  GRID_STEP_FORWARD,
  MIN_PAGE_ROWS,
  ROW_TOP_TOLERANCE_PX,
  UNKNOWN_SIZE,
} from './constants';
import type {
  GridAriaIndices,
  GridMeasureOptions,
  GridNavigationOptions,
} from './types';
import {
  findEnabledIndex,
  getColumnCandidates,
  getGridPosition,
  getIndexRange,
  getRowCandidates,
  getRowPitch,
  getRowRange,
  getVisibleRowCount,
  inferColumnCount,
  parseColumns,
  toAriaIndices,
} from './utils';

/**
 * The number of columns of the grid.
 *
 * The `columns` option wins when it is a whole number of at least 1. Otherwise the count is
 * inferred from the boxes: the number of leading items, in document order, whose registered
 * element has the same top edge as the first registered element, to within a pixel. The boxes
 * are measured each time this runs, because the layout can change between key presses, and only
 * the first row is read. When the option is not set and no element is registered yet, the grid
 * has a single column.
 */
export function resolveGridColumns(options: GridMeasureOptions): number {
  const configured = parseColumns(options.columns);
  if (configured !== null) return configured;

  function* measureTops() {
    for (const id of options.ids) {
      const element = options.getElement(id);
      if (element) yield element.getBoundingClientRect().top;
    }
  }
  const inferred = inferColumnCount(measureTops(), ROW_TOP_TOLERANCE_PX);
  return inferred > 0 ? inferred : FALLBACK_COLUMNS;
}

/**
 * The one-based `aria-rowindex` and `aria-colindex` of an item, or `null` when `id` is not in
 * `ids`. Disabled items have indices too. Columns are resolved as in {@link resolveGridColumns}.
 */
export function getGridAriaIndices(
  id: string,
  options: GridMeasureOptions,
): GridAriaIndices | null {
  const index = options.ids.indexOf(id);
  if (index === -1) return null;
  return toAriaIndices(getGridPosition(index, resolveGridColumns(options)));
}

/**
 * Finds the item a key press moves to in a grid with a fixed number of columns, following the
 * WAI-ARIA Authoring Practices grid pattern.
 *
 * - Arrows move one cell. Up and Down stay in the column; Down from a column the ragged last
 *   row lacks goes to the last item.
 * - Home and End go to the first and last enabled cell of the row. With Ctrl or Cmd they go to
 *   the first and last enabled cell of the grid.
 * - Page Up and Page Down move by the rows that fit in the container, rounded down and never
 *   fewer than one, and stay in the column. A row is measured from its top edge to the next
 *   row's top edge, so gaps count. When the target row is past the edge the key moves to the
 *   edge row, and in the edge row it is not handled. `wrap` has no effect on them.
 * - With `wrap`, Left and Right continue into the previous and next row at a row edge. At the
 *   first and last cell of the grid they stop. Up, Down and the Page keys never wrap.
 * - Disabled cells are skipped: Up, Down and the Page keys keep looking along the column, and
 *   Left and Right along the row. A key with no enabled cell to reach is not handled. In
 *   particular, when the ragged last item is disabled, Down from a column it stands in for is
 *   not handled.
 * - Keys with Alt held, every other key, and arrows, Home, End and the Page keys with no current
 *   item in the list are not handled. Ctrl+Home and Ctrl+End do not need a current item.
 *
 * Returns the id to focus, or `null` when the key is not handled. A returned id is always a
 * handled key, so the host can call `preventDefault`. It can equal `currentId`, for example for
 * Home on the first cell of a row. The function only reads its arguments and the element boxes.
 * It does not move focus.
 */
export function getGridTargetId(
  event: KeyboardEvent,
  options: GridNavigationOptions,
): string | null {
  const { ids, disabled, currentId, wrap, container, getElement } = options;
  if (event.altKey || !GRID_KEYS.includes(event.key)) return null;

  const pick = (candidates: readonly number[]) => {
    const index = findEnabledIndex(candidates, ids, disabled);
    return index === null ? null : (ids[index] ?? null);
  };

  const toGridCorner =
    (event.ctrlKey || event.metaKey) &&
    (event.key === GRID_FIRST_KEY || event.key === GRID_LAST_KEY);
  if (toGridCorner) {
    const all = getIndexRange(0, ids.length - 1);
    return pick(event.key === GRID_FIRST_KEY ? all : all.reverse());
  }

  const currentIndex = currentId === null ? -1 : ids.indexOf(currentId);
  if (currentIndex === -1) return null;

  const columns = resolveGridColumns(options);
  const count = ids.length;
  const rectOf = (id: string | null | undefined) =>
    id === null || id === undefined
      ? undefined
      : getElement(id)?.getBoundingClientRect();
  const pageRows = () => {
    if (container === null) return MIN_PAGE_ROWS;
    return getVisibleRowCount(
      container.getBoundingClientRect().height,
      getRowPitch(
        rectOf(ids[0])?.top,
        rectOf(ids[columns])?.top,
        rectOf(currentId)?.height ?? UNKNOWN_SIZE,
      ),
    );
  };

  switch (event.key) {
    case KeyboardKey.ArrowRight:
      return pick(
        getRowCandidates(currentIndex, columns, count, GRID_STEP_FORWARD, wrap),
      );
    case KeyboardKey.ArrowLeft:
      return pick(
        getRowCandidates(currentIndex, columns, count, GRID_STEP_BACKWARD, wrap),
      );
    case KeyboardKey.ArrowDown:
      return pick(
        getColumnCandidates(
          currentIndex,
          columns,
          count,
          GRID_STEP_FORWARD,
          ARROW_ROWS,
        ),
      );
    case KeyboardKey.ArrowUp:
      return pick(
        getColumnCandidates(
          currentIndex,
          columns,
          count,
          GRID_STEP_BACKWARD,
          ARROW_ROWS,
        ),
      );
    case KeyboardKey.PageDown:
      return pick(
        getColumnCandidates(
          currentIndex,
          columns,
          count,
          GRID_STEP_FORWARD,
          pageRows(),
        ),
      );
    case KeyboardKey.PageUp:
      return pick(
        getColumnCandidates(
          currentIndex,
          columns,
          count,
          GRID_STEP_BACKWARD,
          pageRows(),
        ),
      );
    case KeyboardKey.Home:
    case KeyboardKey.End: {
      const { start, end } = getRowRange(
        getGridPosition(currentIndex, columns).row,
        columns,
        count,
      );
      const row = getIndexRange(start, end);
      return pick(event.key === GRID_FIRST_KEY ? row : row.reverse());
    }
    default:
      return null;
  }
}
