import type { KeynavSelection, SelectMode } from '../enums';

/**
 * What a selection change reads from the collection.
 */
export interface SelectionContext {
  /** Every item id, in document order. */
  ids: readonly string[];
  /** Ids that keep their place but can never be selected by `select` or `selectAll`. */
  disabled: ReadonlySet<string>;
  /** How many items can be selected. */
  selection: KeynavSelection;
}

/**
 * The selected ids and the range anchor of one collection, created by {@link createSelection}.
 *
 * The methods that change the selection only *propose* the next ids and return them, so the
 * caller decides whether to commit them with {@link Selection.set}: a controlled collection
 * waits for its parent first. The anchor is never controlled and changes at once.
 */
export interface Selection {
  /** The selected ids. The same array until the selection changes. */
  readonly selectedIds: readonly string[];
  /** The item a range selection starts from, or `null` when there is none. */
  readonly anchorId: string | null;
  /**
   * The selected ids after selecting `id` with `mode`; the current ids when nothing changes.
   *
   * Nothing happens (the current ids come back and the anchor stays) when selection is none or
   * `id` is unknown or disabled. Single selection treats a range as a replace.
   * - Replace: only `id`, and `id` becomes the anchor.
   * - Toggle: `id` is added or removed, and becomes the anchor either way.
   * - Range: every enabled id from the anchor to `id`, in list order, replacing the selection;
   *   the anchor stays. With no anchor in the list this is a replace.
   */
  select(id: string, mode: SelectMode, context: SelectionContext): readonly string[];
  /** Every enabled id in multiple mode, the current ids otherwise. The anchor stays. */
  selectAll(context: SelectionContext): readonly string[];
  /** No ids, and the anchor is forgotten. */
  clear(): readonly string[];
  /**
   * The selected ids after the ids, the disabled ids or the mode changed: ids that left the list
   * are dropped, single selection keeps its first id, and none keeps nothing. The anchor is
   * reset when it left the list or selection is none.
   */
  reconcile(context: SelectionContext): readonly string[];
  /** Whether `ids` differ from the selected ids, in content or order. */
  differs(ids: readonly string[]): boolean;
  /** Commits `ids` as the selection. Keeps the same array when they are already selected. */
  set(ids: readonly string[]): void;
}
