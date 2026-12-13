import type { ListboxItem } from '../Listbox';

/** The accessible name of the listbox the suites render. */
export const LISTBOX_LABEL = 'Fruit';

/** Six options. Apple and Apricot, and Banana and Blueberry, share a first letter for typeahead. */
export const FRUIT_ITEMS: ListboxItem[] = [
  { id: 'apple', label: 'Apple' },
  { id: 'apricot', label: 'Apricot' },
  { id: 'banana', label: 'Banana' },
  { id: 'blueberry', label: 'Blueberry' },
  { id: 'cherry', label: 'Cherry' },
  { id: 'date', label: 'Date' },
];

/** The ids of {@link FRUIT_ITEMS}, in order. */
export const FRUIT_IDS: string[] = FRUIT_ITEMS.map(({ id }) => id);

/** The accessible name of the buttons around a collection, to test Tab in and out. */
export const BEFORE_LABEL = 'Before';
export const AFTER_LABEL = 'After';
