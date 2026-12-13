import type {
  KeynavLayout,
  KeynavSelection,
  SelectionModel,
  SelectMode,
} from '../enums';
import type { GridAriaIndices } from '../layouts';
import type { SpatialNavigationOptions } from '../layouts/spatial';
import type { KeynavUnregister } from '../registry';
import type { Selection } from '../selection';
import type { Typeahead } from '../typeahead';

/**
 * Typeahead settings. Pass `true` or an object to turn typeahead on, `false` to turn it off.
 */
export interface KeynavTypeaheadOptions {
  /**
   * How long a pause, in milliseconds, clears the typed prefix. Defaults to 500, a value chosen
   * for this library; the WAI-ARIA Authoring Practices do not give one.
   */
  timeoutMs?: number;
}

/**
 * Options for {@link createKeynav}. Only `ids` is required.
 */
export interface CreateKeynavOptions {
  /** Every item id, in document order. */
  ids: readonly string[];
  /** How items are arranged. Defaults to {@link KeynavLayout.Vertical}. */
  layout?: KeynavLayout;
  /**
   * Number of columns for {@link KeynavLayout.Grid}. A whole number of at least 1. When it is
   * not set, the columns are inferred from the registered elements: the number of leading
   * items that share the first item's top edge, measured on each key press. Until an element
   * is registered the grid has one column.
   */
  columns?: number;
  /** Whether moving past the last item goes to the first, and the reverse. Defaults to `false`. */
  wrap?: boolean;
  /** Whether the collection reads right to left, which swaps the horizontal arrows. */
  rtl?: boolean;
  /** How many items can be selected. Defaults to {@link KeynavSelection.None}. */
  selection?: KeynavSelection;
  /**
   * Whether moving focus also selects the focused item, replacing the selection. Defaults to
   * `true` for {@link KeynavSelection.Single} and `false` otherwise. It has no effect when
   * selection is none.
   */
  selectionFollowsFocus?: boolean;
  /**
   * The selected ids, which makes the selection controlled: it only changes when you pass new
   * ids. Every change the user makes is sent to `onSelectedIdsChange` instead. Leave it
   * `undefined` for an uncontrolled selection. Ids that are not in `ids` are dropped, and
   * single selection keeps the first. A disabled id that you pass stays selected.
   */
  selectedIds?: readonly string[];
  /**
   * The ids selected when the controller is created, for an uncontrolled selection. It is read
   * once, and sanitized like `selectedIds` without calling `onSelectedIdsChange`.
   */
  defaultSelectedIds?: readonly string[];
  /** How plain and modified key presses change a multiple selection. */
  selectionModel?: SelectionModel;
  /**
   * Typeahead settings. Defaults to on, with a 500 ms timeout, but nothing happens without a
   * `typeaheadHandler`. Typing characters moves focus to the next enabled item whose name starts
   * with them (case-insensitive); repeating one character cycles through the items that start
   * with it. It is off while Ctrl, Meta or Alt is held, and the space bar only counts once
   * something has been typed.
   */
  typeahead?: boolean | KeynavTypeaheadOptions;
  /**
   * Returns the name typeahead matches for an item. Without it, the trimmed text content of the
   * item's registered element is used. Read only while the user is typing.
   */
  getItemText?: (id: string) => string;
  /** Ids that keep their place but never receive focus. */
  disabledIds?: readonly string[];
  /** For {@link KeynavLayout.Spatial}: how far apart, in pixels, two items can sit and still share a row. */
  rowTolerance?: number;
  /**
   * For {@link KeynavLayout.Spatial}: the handler that picks neighbors from the item boxes. Pass
   * `getSpatialTargetId` from `@wrenkit/keynav/spatial`. It lives in its own entry so apps that
   * never use the spatial layout do not ship it.
   *
   * Without it the spatial layout keeps its first-paint behavior for good: a grid when `columns`
   * is a whole number of at least 1, otherwise a vertical list, and nothing is measured. There
   * is no warning. Other layouts ignore it.
   */
  spatialHandler?: KeynavSpatialHandler;
  /**
   * Turns typeahead on: pass `createTypeahead` from `@wrenkit/keynav/typeahead`. It lives in its
   * own entry so apps that do not need typeahead do not ship it. The controller calls it once
   * per handler, when the first character is typed, to make the buffer for this collection, and
   * destroys that buffer when the handler changes or the controller is destroyed.
   *
   * Without it there is no typeahead, whatever `typeahead` says. `useKeynav` from
   * `@wrenkit/keynav` passes `createTypeahead` for you.
   */
  typeaheadHandler?: KeynavTypeaheadHandler;
  /**
   * Turns selection on: pass `createSelection` from `@wrenkit/keynav/selection`. It lives in its
   * own entry so apps that do not need selection do not ship it. The controller calls it once,
   * when it is created, with `selectedIds` or `defaultSelectedIds` to make the selection state
   * for this collection, and calls it again with the current selection when the handler
   * changes. When the handler is removed the selection is dropped.
   *
   * Without it nothing can be selected: `selectedIds` stays empty and `select`, `selectAll` and
   * `clearSelection` do nothing, whatever `selection` says. `useKeynav` from `@wrenkit/keynav`
   * passes `createSelection` for you.
   */
  selectionHandler?: KeynavSelectionHandler;
  /** Called with the new focused id when focus moves. */
  onFocusedIdChange?: (id: string | null) => void;
  /**
   * Called with the new selected ids when they change, in the order the selection produced
   * them (list order for `select`, `selectAll`). It is also called, with the pruned ids, when
   * the ids or options change and some selected ids no longer fit; for a controlled selection
   * it is the only way the selection changes.
   */
  onSelectedIdsChange?: (ids: readonly string[]) => void;
  /**
   * Called with the id of the focused item when Enter or the Enter key of the numeric keypad is
   * pressed, with any modifiers. The focused item is the one in the tab order, so before focus
   * has moved it is the first enabled item. It is never called for a disabled item. The key press
   * is handled, so `handleKeyDown` returns `true` and the page should not act on Enter itself;
   * without this callback the key is not handled. Enter never changes the selection: Space does.
   */
  onActivate?: (id: string) => void;
  /**
   * Called with the id of the focused item when F2 is pressed. It follows the same rules as
   * `onActivate`. The library only reports the request: it renders no rename field.
   */
  onRename?: (id: string) => void;
  /**
   * Called with the id of the focused item when the ContextMenu key or Shift+F10 is pressed
   * (Shift+F10 only without Ctrl, Meta or Alt). It follows the same rules as `onActivate`. The
   * library only reports the request: it renders no menu and does not open one.
   */
  onMenu?: (id: string) => void;
}

/**
 * Finds the item a key press moves to in the spatial layout, or `null` when the key is not
 * handled. `getSpatialTargetId` from `@wrenkit/keynav/spatial` is the one to pass; the
 * controller calls it with the measured item elements.
 */
export type KeynavSpatialHandler = (
  event: KeyboardEvent,
  options: SpatialNavigationOptions,
) => string | null;

/**
 * Makes the typed-prefix buffer of one collection. `createTypeahead` from
 * `@wrenkit/keynav/typeahead` is the one to pass.
 */
export type KeynavTypeaheadHandler = () => Typeahead;

/**
 * Makes the selection state of one collection from the ids selected at the start.
 * `createSelection` from `@wrenkit/keynav/selection` is the one to pass.
 */
export type KeynavSelectionHandler = (initialIds: readonly string[]) => Selection;

/**
 * Typeahead settings after defaults are applied.
 */
export interface KeynavTypeahead {
  /** Whether typeahead is on. */
  enabled: boolean;
  /** How long a pause, in milliseconds, clears the typed prefix. */
  timeoutMs: number;
}

/**
 * The values used for options the caller leaves out.
 */
export interface KeynavDefaults {
  /** Default layout. */
  layout: KeynavLayout;
  /** Default wrap behavior. */
  wrap: boolean;
  /** Default selection mode. */
  selection: KeynavSelection;
  /** Default typeahead settings. */
  typeahead: KeynavTypeahead;
}

/**
 * Options with every default applied.
 */
export type ResolvedKeynavOptions = Omit<
  CreateKeynavOptions,
  keyof KeynavDefaults | 'selectionFollowsFocus'
> &
  KeynavDefaults & {
    /** `selectionFollowsFocus` with its default applied. */
    selectionFollowsFocus: boolean;
  };

/**
 * The tab index an item should render: 0 for the one item in the tab order, -1 for every other item.
 */
export type KeynavTabIndex = 0 | -1;

/**
 * The row and column of one grid cell as ARIA attributes, both starting at 1:
 * `aria-rowindex` and `aria-colindex`. The keys are the attribute names, so the object can be
 * spread onto a cell.
 */
export type KeynavAriaIndices = GridAriaIndices;

/**
 * Called after the controller state changes.
 */
export type KeynavListener = () => void;

/**
 * Stops a listener added with {@link Keynav.subscribe}.
 */
export type KeynavUnsubscribe = () => void;

/**
 * A keyboard navigation controller for one collection, created by {@link createKeynav}.
 */
export interface Keynav {
  /**
   * Connects an item element to its id. Returns a function that removes this registration.
   * Registering the same id and element again keeps one entry, so React Strict Mode's
   * register, unregister, register sequence is safe and keeps the focused id.
   */
  register(id: string, element: HTMLElement): KeynavUnregister;
  /**
   * Replaces the item ids. When the focused id is removed, focus state moves to the nearest
   * remaining enabled item, without moving DOM focus.
   */
  setIds(ids: readonly string[]): void;
  /**
   * Updates some options; the rest keep their current values. Passing `ids` works like
   * {@link Keynav.setIds}.
   */
  setOptions(options: Partial<CreateKeynavOptions>): void;
  /** Sets the element that contains the items, or `null` to clear it. */
  setContainer(element: HTMLElement | null): void;
  /**
   * Calls `listener` whenever `focusedId` or `selectedIds` changes. Returns a function that
   * removes it.
   * Shaped for React's `useSyncExternalStore`.
   */
  subscribe(listener: KeynavListener): KeynavUnsubscribe;
  /**
   * Handles a key press on the collection. Returns `true` when the key was handled, so the
   * host can call `preventDefault`, and `false` otherwise.
   *
   * In multiple selection with the replace model (the default) it also handles the selection
   * keys: a movement key replaces the selection with the focused item, Shift extends a range from
   * the anchor, Ctrl (Cmd on macOS) moves focus only, Ctrl or Cmd with A selects all, and Ctrl or
   * Cmd or Shift with Space toggles the focused item. The `selectionHandler` option is needed.
   *
   * The vertical and horizontal layouts handle the arrow keys of their axis, Home and End,
   * following the WAI-ARIA Authoring Practices listbox pattern; see `getLinearTargetId`.
   * The grid layout handles the four arrows, Home and End (with Ctrl or Cmd for the grid
   * corners) and Page Up and Page Down, following the grid pattern; see `getGridTargetId`.
   * The spatial layout handles the four arrows from the item boxes, with a wrap to the opposite
   * edge of the same row or column, and Home and End in document order; see
   * `getSpatialTargetId`, passed as the `spatialHandler` option. Until an item has a layout, and
   * always without the handler, it behaves as a vertical list, or as a grid when `columns` is set.
   * Movement starts from the focused item, or from the tab stop when nothing is focused. A key
   * that would move past the edge with `wrap` off returns `false`, so the page can scroll.
   * Keys with Alt held and keys of the other axis return `false`. A key that is no navigation key
   * is tried as a typeahead character (see `typeahead`); it returns `false` when no item matches.
   */
  handleKeyDown(event: KeyboardEvent): boolean;
  /**
   * Applies the selection a key press asks for in the replace model of multiple selection, and
   * returns `true` when it is a selection key. Pass `targetId`, the item focus moves to, for a
   * movement key; leave it out for a key that does not move focus (select all, and the Space
   * variants that toggle the focused item). {@link Keynav.handleKeyDown} does this for you; call
   * it yourself only when you own the focused id, like the controlled React hook, which moves
   * focus later. It moves no focus. Without the `selectionHandler`, and for single selection,
   * the toggle model and no selection, it does nothing and returns `false`.
   */
  handleSelectionKey(event: KeyboardEvent, targetId?: string | null): boolean;
  /**
   * Calls `onActivate`, `onRename` or `onMenu` for the key press with the focused item, and
   * returns `true` when it did. It returns `false` for any other key, when the callback is not
   * set, and when no item can be focused. {@link Keynav.handleKeyDown} does this first; call it
   * yourself only when you own the focused id, like the controlled React hook. It moves no focus.
   */
  handleActionKey(event: KeyboardEvent): boolean;
  /**
   * The id that {@link Keynav.handleKeyDown} would move focus to for this key press, or `null`
   * when it would not handle the key. It changes no focus state, sends no notification and moves
   * no DOM focus. The one thing it does change is the typed prefix of typeahead: a typed
   * character is added to it (once per event object, so asking again with the same event does not
   * type it twice), which is why a host that only calls this method still gets typeahead. A host
   * that owns the focused id (for example a controlled React component) uses it to ask for the
   * move first, and calls {@link Keynav.setFocusedId} once the move is accepted.
   */
  getTargetId(event: KeyboardEvent): string | null;
  /**
   * The tab index for an item. Exactly one enabled item gets 0: the focused item, or the
   * first enabled item when nothing is focused. Every other item, and every disabled item, gets -1.
   */
  getTabIndex(id: string): KeynavTabIndex;
  /**
   * The one-based `aria-rowindex` and `aria-colindex` of an item in the grid layout, or `null`
   * for an unknown id and for every other layout. Disabled items have indices too. When the
   * `columns` option is not set, the columns are inferred from the registered elements' boxes, as
   * for navigation, so it should be read after the items are registered.
   */
  getAriaIndices(id: string): KeynavAriaIndices | null;
  /** The focused item id, or `null` when no item is focused. */
  readonly focusedId: string | null;
  /**
   * Focuses an item: updates `focusedId`, notifies subscribers when it changed, then calls
   * `focus()` on the item's registered element. Pass `null` to clear focus state. Ids that are
   * unknown or disabled are ignored.
   */
  setFocusedId(id: string | null): void;
  /** The selected ids, in the order the selection produced them. The same array until they change. */
  readonly selectedIds: readonly string[];
  /**
   * Selects an item. Needs the `selectionHandler` option. `mode` defaults to {@link SelectMode.Replace}. Does nothing when selection
   * is none or the id is unknown or disabled. For a controlled selection (`selectedIds`) the new
   * ids go to `onSelectedIdsChange` and `selectedIds` waits for the parent. It does not move
   * focus. Replace selects only the id; toggle adds or removes it; range selects every enabled id from the
   * anchor (the last replaced or toggled id) to it.
   */
  select(id: string, mode?: SelectMode): void;
  /** Selects every enabled item in multiple mode; does nothing otherwise. */
  selectAll(): void;
  /** Clears the selection and the range anchor. */
  clearSelection(): void;
  /**
   * Removes every listener, registration and the container. Methods called afterwards do not
   * throw; they do nothing, and reads return the last state.
   */
  destroy(): void;
}

/**
 * The mutable state behind one controller.
 */
export interface KeynavState {
  /** The raw options as last passed in. */
  options: CreateKeynavOptions;
  /** `options` with defaults applied. */
  resolved: ResolvedKeynavOptions;
  /** `resolved.disabledIds` as a set, for constant-time lookups. */
  disabled: ReadonlySet<string>;
  /** The focused item id. */
  focusedId: string | null;
  /** The one id whose tab index is 0, or `null` when no item is enabled. */
  tabStopId: string | null;
  /** The element that contains the items. */
  container: HTMLElement | null;
  /** Whether {@link Keynav.destroy} was called. */
  destroyed: boolean;
}
