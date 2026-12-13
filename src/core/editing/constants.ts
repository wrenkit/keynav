/** The tag name, in lower case, of the element whose `type` decides if it takes text. */
export const INPUT_TAG_NAME = 'input';

/** Elements that are editable whatever their attributes: they take typed text or arrow keys. */
export const EDITABLE_TAG_NAMES: string[] = ['textarea', 'select'];

/**
 * The `type` values of an `input` that accepts text, or a value that the arrow keys edit. The
 * browser reports an unknown or missing type as `text`, which is on this list. Checkboxes,
 * radios, buttons, files, colors, ranges and hidden inputs are not.
 */
export const EDITABLE_INPUT_TYPES: string[] = [
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  'date',
  'datetime-local',
  'month',
  'week',
  'time',
];

/** Matches an element that has a `contenteditable` attribute, whatever its value. */
export const CONTENT_EDITABLE_SELECTOR = '[contenteditable]';

/** The `contenteditable` value that turns editing off for an element and its descendants. */
export const CONTENT_EDITABLE_OFF = 'false';
