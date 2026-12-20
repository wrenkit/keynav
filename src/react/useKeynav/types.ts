import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from 'react';
import type { SelectMode } from '@core/enums';
import type {
  CreateKeynavOptions,
  KeynavAriaIndices,
  KeynavTabIndex,
} from '@core/createKeynav';

/**
 * Options for {@link useKeynav}: every {@link CreateKeynavOptions} option, plus controlled and
 * uncontrolled focus. Only `ids` is required.
 */
export interface UseKeynavOptions extends CreateKeynavOptions {
  /**
   * The focused id, for controlled focus. Passing it (including `null`) makes the parent the
   * owner: a key press calls `onFocusedIdChange` with the id it wants to move to, and focus only
   * moves once the parent passes that id back. Leave it out for uncontrolled focus.
   */
  focusedId?: string | null;
  /** The focused id on the first render, for uncontrolled focus. Later values are ignored. */
  defaultFocusedId?: string | null;
  /**
   * Called with the id focus should move to. In uncontrolled mode it is called after focus moved,
   * for key presses, `setFocusedId`, and when an ids change moves focus off a removed or disabled
   * item. In controlled mode it is called instead of moving, and is not called back with the
   * value the parent passed in.
   */
  onFocusedIdChange?: (id: string | null) => void;
}

/**
 * The options that go to the core controller: everything except the focus options the hook
 * owns.
 */
export type UseKeynavCoreOptions = Omit<
  UseKeynavOptions,
  'focusedId' | 'defaultFocusedId' | 'onFocusedIdChange'
>;

/**
 * Props for the element that contains the items. Spread them onto it.
 */
export interface KeynavContainerProps {
  /** Connects the element to the controller. Stable for the life of the component. */
  ref: (element: HTMLElement | null) => void;
  /** Handles the collection keys and calls `preventDefault` for every key it handles. */
  onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

/**
 * Props for one item. Spread them onto the item element.
 */
export interface KeynavItemProps extends Partial<KeynavAriaIndices> {
  /** Registers the element under its id. The same function is returned for an id on every render. */
  ref: (element: HTMLElement | null) => void;
  /** 0 for the one item in the tab order, -1 for every other item. */
  tabIndex: KeynavTabIndex;
  /** Present (as an empty string) on the focused item only, for styling. */
  'data-focused': '' | undefined;
  /**
   * Whether the item is selected. Left out when `selection` is not set or none. Only roles that
   * support it (`option`, `gridcell`, `row`, `tab`, `treeitem`) should carry it.
   */
  'aria-selected': boolean | undefined;
  /**
   * Present when selection is on, and left out otherwise. A plain click selects only the item, a
   * click with Cmd (macOS) or Ctrl (elsewhere) toggles it, and a Shift click selects the range
   * from the anchor; each also focuses the item. The toggle modifier wins over Shift.
   */
  onClick: ((event: MouseEvent<HTMLElement>) => void) | undefined;
}

/**
 * What {@link useKeynav} returns.
 */
export interface UseKeynavResult {
  /** Props for the container element. */
  containerProps: KeynavContainerProps;
  /**
   * Props for the item with `id`: its ref, `tabIndex`, `data-focused`, `aria-selected` and
   * `onClick` when selection is on, and in the grid layout `aria-rowindex` and `aria-colindex`.
   */
  getItemProps: (id: string) => KeynavItemProps;
  /** The focused id, or `null` when no item is focused. */
  focusedId: string | null;
  /**
   * Focuses an item. Uncontrolled, it moves state and DOM focus like the core `setFocusedId`.
   * Controlled, it only calls `onFocusedIdChange`.
   */
  setFocusedId: (id: string | null) => void;
  /** The selected ids, in the order the selection produced them. */
  selectedIds: readonly string[];
  /**
   * Selects an item; `mode` defaults to replace. Like the core `select`: with `selectedIds`
   * passed, it only calls `onSelectedIdsChange`.
   */
  select: (id: string, mode?: SelectMode) => void;
  /** Selects every enabled item in multiple mode. */
  selectAll: () => void;
  /** Clears the selection. */
  clearSelection: () => void;
}
