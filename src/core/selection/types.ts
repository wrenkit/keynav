import type { KeynavSelection, SelectionModel, SelectMode } from '../enums';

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
 * What a key press reads from the collection, on top of {@link SelectionContext}.
 */
export interface SelectionKeyContext extends SelectionContext {
  /** The selection model. Defaults to {@link SelectionModel.Replace}. */
  selectionModel?: SelectionModel;
  /**
   * The item the key press starts from: the focused item, or the one in the tab order when
   * nothing is focused. `null` when no item is enabled.
   */
  currentId: string | null;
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
  /**
   * The selected ids a key press asks for in multiple selection, or `undefined` when the key is
   * not a selection key for the model (single and none selection are never handled, and
   * `undefined` also means "focus moves only" for a move in the toggle model). `targetId` is the
   * item focus moves to, or `null` for a key that does not move focus. Like `select`, it only
   * proposes, and sets the anchor.
   *
   * The replace model (the default):
   *
   * | Key | Result |
   * | --- | --- |
   * | A movement key | Only the target; with Shift, the range from the anchor (or from `currentId` when there is none) to the target; with the toggle modifier (Cmd on macOS, Ctrl elsewhere), the current selection |
   * | Toggle modifier + A | Every enabled id |
   * | Toggle modifier + Space, or Shift + Space | Toggles `currentId` and makes it the anchor |
   *
   * The toggle model: movement keys change nothing, except Shift, which extends the range as in
   * the replace model; Space toggles `currentId` and makes it the anchor; Shift + Space selects
   * the range from the anchor to `currentId`; there is no select all.
   */
  handleKey(
    event: KeyboardEvent,
    targetId: string | null,
    context: SelectionKeyContext,
  ): readonly string[] | undefined;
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
