import { isRangeModifier, isToggleModifier } from '@keys/selectionKeys';
import type { SelectionModifierEvent } from '@keys/selectionKeys';
import { KeynavSelection, SelectMode } from '../enums';

/**
 * How a click changes the selection: the toggle modifier (Cmd on macOS, Ctrl elsewhere) toggles
 * the item, Shift selects the range from the anchor, and a plain click selects only the item.
 * The toggle modifier wins over Shift.
 */
export function getClickSelectMode(event: SelectionModifierEvent): SelectMode {
  if (isToggleModifier(event)) return SelectMode.Toggle;
  return isRangeModifier(event) ? SelectMode.Range : SelectMode.Replace;
}

/** Whether two id lists hold the same ids in the same order. */
export function isSameIds(
  first: readonly string[],
  second: readonly string[],
): boolean {
  return (
    first.length === second.length && first.every((id, index) => id === second[index])
  );
}

/** `ids` that are in `all`, in the order of `all`, each once. */
export function getOrderedIds(
  all: readonly string[],
  ids: readonly string[],
): string[] {
  const wanted = new Set(ids);
  return all.filter((id) => wanted.has(id));
}

/**
 * The enabled ids from `anchorId` to `id`, both included, in list order whichever comes first.
 * Empty when either is not in the list.
 */
export function getRangeIds(
  ids: readonly string[],
  disabled: ReadonlySet<string>,
  anchorId: string,
  id: string,
): string[] {
  const from = ids.indexOf(anchorId);
  const to = ids.indexOf(id);
  if (from === -1 || to === -1) return [];
  return ids
    .slice(Math.min(from, to), Math.max(from, to) + 1)
    .filter((candidate) => !disabled.has(candidate));
}

/** Whether `id` can be selected: selection is on, and the id is in the list and enabled. */
export function canSelect(
  id: string,
  ids: readonly string[],
  disabled: ReadonlySet<string>,
  selection: KeynavSelection,
): boolean {
  return selection !== KeynavSelection.None && ids.includes(id) && !disabled.has(id);
}

/**
 * The selected ids that still fit the collection: ids that left the list are dropped and the
 * order is kept. Single selection keeps the first, and none keeps nothing.
 */
export function pruneSelection(
  selectedIds: readonly string[],
  ids: readonly string[],
  selection: KeynavSelection,
): string[] {
  if (selection === KeynavSelection.None) return [];
  const kept = selectedIds.filter((id) => ids.includes(id));
  return selection === KeynavSelection.Single ? kept.slice(0, 1) : kept;
}
