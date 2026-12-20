/** The start of a link to another page of this Storybook, as the docs content writes it. */
export const STORYBOOK_PATH_PREFIX = '?path=';

/** The Storybook manager page, which draws the sidebar around the preview. */
export const MANAGER_PAGE = '/';

/** Opens a link in the top window, so a new tab shows the manager and not the bare preview. */
export const TOP_WINDOW = '_top';

/** Keeps an in-page link inside the preview, as Storybook's own Markdown links do. */
export const SAME_FRAME = '_self';

/** A link that asks for a new tab itself. */
export const BLANK_TARGET = '_blank';

/** The start of a link to a place inside the same page. */
export const HASH_PREFIX = '#';

/** The `button` of a click with the main (left) mouse button. */
export const MAIN_BUTTON = 0;

/** The Storybook channel event that asks the manager to navigate (`NAVIGATE_URL`). */
export const NAVIGATE_URL_EVENT = 'navigateUrl';
