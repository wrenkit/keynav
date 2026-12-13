import type { HTMLInputTypeAttribute } from 'react';
import { FRUIT_IDS } from '../fixtures';

/** The option that holds the field in these suites: Apricot, the second one. */
export const EDIT_ITEM_ID = FRUIT_IDS[1];

/** The accessible name of the field. */
export const EDIT_FIELD_LABEL = 'Rename Apricot';

/** What the user types into the field. It has a space so the space bar is covered. */
export const TYPED_TEXT = 'b l';

/** Input types that take text, so the collection pauses while focus is in one. */
export const TEXT_INPUT_TYPES: HTMLInputTypeAttribute[] = [
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
];

/** Input types that take no text, so the collection keeps working with focus in one. */
export const NON_TEXT_INPUT_TYPES: HTMLInputTypeAttribute[] = ['checkbox', 'radio'];
