import { hasCommandModifier } from '@keys/modifiers';
import { PRINTABLE_KEY_LENGTH, SEARCH_STEP, SPACE_CHARACTER } from './constants';

/**
 * Whether a key press adds a character to the prefix: a printable character (exactly one
 * character, so `ArrowDown` and `Dead` are not) with no Ctrl, Meta or Alt held. Shift is allowed.
 * The space bar only counts once the prefix has text, so it stays free for activation and
 * selection when nothing has been typed.
 */
export function isTypeaheadCharacter(
  event: KeyboardEvent,
  bufferIsEmpty: boolean,
): boolean {
  if (hasCommandModifier(event)) return false;
  if ([...event.key].length !== PRINTABLE_KEY_LENGTH) return false;
  return !(bufferIsEmpty && event.key === SPACE_CHARACTER);
}

function isRepeatedCharacter(prefix: string): boolean {
  const characters = [...prefix];
  return characters.every((character) => character === characters[0]);
}

/**
 * The text a name is matched against for a typed `prefix`. One character repeated (`bb`) is the
 * single character (`b`), because repeating it asks for the next item that starts with it.
 */
export function getMatchPrefix(prefix: string): string {
  return isRepeatedCharacter(prefix) ? [...prefix][0] : prefix;
}

/**
 * The index the search starts from for a typed `prefix`. One character, or one character
 * repeated, starts after the focused item (index `currentIndex`) so repeating it cycles through
 * the items that start with it. A longer prefix starts at the focused item. With no focused item
 * (`currentIndex` -1) the search starts at the first item.
 */
export function getSearchStart(prefix: string, currentIndex: number): number {
  return isRepeatedCharacter(prefix)
    ? currentIndex + SEARCH_STEP
    : Math.max(currentIndex, 0);
}

/**
 * The first enabled id, from `startIndex` and wrapping past the end of the list, whose name
 * starts with `prefix`, ignoring case. `null` when none does. A name is read only when its item
 * is reached.
 */
export function findPrefixMatch(
  ids: readonly string[],
  startIndex: number,
  prefix: string,
  disabled: ReadonlySet<string>,
  getText: (id: string) => string,
): string | null {
  const wanted = prefix.toLowerCase();
  for (let count = 0; count < ids.length; count += 1) {
    const id = ids[(startIndex + count) % ids.length];
    if (!disabled.has(id) && getText(id).toLowerCase().startsWith(wanted)) return id;
  }
  return null;
}

/**
 * The name of an item: what `getItemText` returns for it, or else the text content of its
 * element, trimmed. The element is looked up only without `getItemText`. Empty when there is
 * neither.
 */
export function readItemText(
  id: string,
  getItemText: ((id: string) => string) | undefined,
  getElement: (id: string) => HTMLElement | undefined,
): string {
  return (getItemText ? getItemText(id) : (getElement(id)?.textContent ?? '')).trim();
}
