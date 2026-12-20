/** The attribute the integration test components put on every collection item. */
export const ITEM_ID_ATTRIBUTE = 'data-item-id';

/** Matches every collection item the test components render. */
export const ITEM_SELECTOR = `[${ITEM_ID_ATTRIBUTE}]`;

/** The `tabIndex` of the one item that is in the tab order. */
export const TAB_STOP_TAB_INDEX = 0;

/** How many items are in the tab order of a healthy collection, whatever key was pressed. */
export const EXPECTED_TAB_STOP_COUNT = 1;

/** The `aria-selected` value of a selected item. */
export const SELECTED_ARIA_VALUE = 'true';
