import type { UseKeynavOptions } from '@react';
import type { ListboxItem } from '../Listbox';

export interface GridProps extends Omit<
  UseKeynavOptions,
  'ids' | 'disabledIds' | 'layout' | 'columns'
> {
  /** The accessible name of the grid. */
  label: string;
  /** The cells, in reading order. The last row may be short. */
  items: ListboxItem[];
  /** How many cells make a row. */
  columns: number;
}
