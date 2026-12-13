import {
  CONTENT_EDITABLE_OFF,
  CONTENT_EDITABLE_SELECTOR,
  EDITABLE_INPUT_TYPES,
  EDITABLE_TAG_NAMES,
  INPUT_TAG_NAME,
} from './constants';

/**
 * Whether an event target is somewhere the user types or edits with the arrow keys: an `input`
 * whose type accepts text, a `textarea`, a `select`, or an element inside a `contenteditable`
 * host (the nearest `contenteditable` decides, so `false` inside `true` is not editable).
 * Checkboxes, radios, buttons and other inputs that take no text are not editable, and neither
 * is a target that is not an element, such as `document` or a text node.
 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (EDITABLE_TAG_NAMES.includes(target.localName)) return true;
  if (target instanceof HTMLInputElement && target.localName === INPUT_TAG_NAME) {
    return EDITABLE_INPUT_TYPES.includes(target.type);
  }
  const host = target.closest(CONTENT_EDITABLE_SELECTOR);
  return host !== null && host.getAttribute('contenteditable') !== CONTENT_EDITABLE_OFF;
}
