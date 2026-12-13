import type { UseKeynavOptions } from '@react';
import type { FixtureBoxes } from '@test/fixtureBoxes';
import type { ListboxItem } from '../Listbox';

export interface MasonryProps extends Omit<
  UseKeynavOptions,
  'ids' | 'disabledIds' | 'layout' | 'spatialHandler'
> {
  /** The accessible name of the toolbar. */
  label: string;
  /** The tiles, in document order. */
  items: ListboxItem[];
  /** The box of each tile, keyed by id. jsdom has no layout, so the component reports these. */
  boxes: FixtureBoxes;
}
