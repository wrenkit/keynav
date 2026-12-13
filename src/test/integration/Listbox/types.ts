import type { UseKeynavOptions } from '@react';

/** One option of the test listbox. */
export interface ListboxItem {
  id: string;
  /** What the option shows, and what typeahead matches. */
  label: string;
  disabled?: boolean;
}

/** A text field rendered inside one option, to test pausing while the user edits. */
export interface ListboxEditField {
  /** The option that holds the field. */
  itemId: string;
  /** The accessible name of the field. */
  label: string;
}

export interface ListboxProps extends Omit<UseKeynavOptions, 'ids' | 'disabledIds'> {
  /** The accessible name of the listbox. */
  label: string;
  items: ListboxItem[];
  editField?: ListboxEditField;
}
