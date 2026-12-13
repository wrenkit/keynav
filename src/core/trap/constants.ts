/**
 * The selectors of the elements that can take keyboard focus. This is the only list: an element
 * that matches one of them is a candidate, then {@link EXCLUDED_SELECTORS}, the tabindex, and
 * the hidden and inert checks decide whether it is tabbable.
 */
export const FOCUSABLE_SELECTORS: string[] = [
  'a[href]',
  'area[href]',
  'button',
  'input',
  'select',
  'textarea',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]',
  '[tabindex]',
];

/** The focusable selectors as one selector list, for `querySelectorAll`. */
export const FOCUSABLE_SELECTOR = FOCUSABLE_SELECTORS.join(',');

/**
 * Matches an element that is never tabbable, whatever its tabindex: a disabled control (also
 * inside a disabled fieldset) and a hidden input.
 */
export const EXCLUDED_SELECTORS: string[] = [':disabled', 'input[type="hidden"]'];

/** Matches the `hidden` attribute. An element with it, or inside one, is not rendered. */
export const HIDDEN_ATTRIBUTE_SELECTOR = '[hidden]';

/** Matches the `inert` attribute. An element with it, or inside one, cannot take focus. */
export const INERT_SELECTOR = '[inert]';

/** The attribute that sets an element's tab order. */
export const TABINDEX_ATTRIBUTE = 'tabindex';

/** The `tabindex` that makes an element focusable by script but never by the Tab key. */
export const PROGRAMMATIC_TABINDEX = '-1';

/** The tab order of an element with no positive tabindex: after every positive one. */
export const NATURAL_TAB_ORDER = 0;

/** The computed `display` value of an element that is not rendered. */
export const DISPLAY_NONE = 'none';

/** The computed `visibility` values of an element that is not shown and cannot take focus. */
export const INVISIBLE_VISIBILITY_VALUES: string[] = ['hidden', 'collapse'];

/** Whether a trap returns focus to the element focused before it activated, when not told. */
export const DEFAULT_RETURN_FOCUS = true;
