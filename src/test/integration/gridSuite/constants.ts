import type { ListboxItem } from '../Listbox';

/** The accessible name of the grid. */
export const GRID_LABEL = 'Photos';

/** Cells in the grid. With three columns the last row holds two, so the grid is ragged. */
export const CELL_COUNT = 8;

/** Cells per row. */
export const COLUMNS = 3;

/** The cells, `cell-1` to `cell-8`, in reading order. */
export const CELLS: ListboxItem[] = Array.from({ length: CELL_COUNT }, (_, index) => ({
  id: `cell-${index + 1}`,
  label: `Cell ${index + 1}`,
}));

/** The ids of {@link CELLS}, in order. */
export const CELL_IDS: string[] = CELLS.map(({ id }) => id);
