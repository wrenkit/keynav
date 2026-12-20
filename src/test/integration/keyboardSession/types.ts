/**
 * What a test can observe about one collection at one moment, all read from the DOM.
 */
export interface CollectionSnapshot {
  /** Every item id, in document order. */
  ids: string[];
  /** The id of the item that holds DOM focus, or `null` when focus is elsewhere. */
  focusedId: string | null;
  /** The ids of the items with `tabIndex` 0. A healthy collection has exactly one. */
  tabStopIds: string[];
  /** The ids of the items with `aria-selected="true"`, in document order. */
  selectedIds: string[];
  /** The ids of the items that carry an `aria-selected` attribute at all. */
  selectableIds: string[];
}
