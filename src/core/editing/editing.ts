import { KeyboardKey } from '@keys/KeyboardKey';
import { isEditableTarget } from './utils';

/**
 * Whether the collection must ignore a key press because focus is in an editable descendant of
 * an item, so typing and moving the caret stay in the field. Escape is the exception: it is
 * never paused, so it stays with the app (the collection itself does not use it).
 */
export function isEditingKey(event: KeyboardEvent): boolean {
  return event.key !== KeyboardKey.Escape && isEditableTarget(event.target);
}
