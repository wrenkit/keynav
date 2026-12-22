import type { MobileViewport } from './types';

/** The phone viewports the mobile checks use: a common phone, and the iPhone the review used. */
export const MOBILE_VIEWPORTS: MobileViewport[] = [
  { name: '375x812', width: 375, height: 812 },
  { name: '440x796', width: 440, height: 796 },
];

/** The manager address of one docs page, with the Storybook shell around it. */
export const MANAGER_DOCS_PATH_PREFIX = '/?path=/docs/';

/** The manager address of one story, with the Storybook shell around it. */
export const MANAGER_STORY_PATH_PREFIX = '/?path=/story/';

/** The preview frame the manager draws the current page in. */
export const PREVIEW_IFRAME = '#storybook-preview-iframe';

/** The docs content, which is rendered once the page is ready. */
export const DOCS_ROOT = '#storybook-docs';

/** The visually hidden heading that names a story once it is rendered. */
export const STORY_HEADING = '.sb-story-landmarks__title';

/** How many overflowing elements a failure lists. */
export const MAX_REPORTED_ELEMENTS = 5;

/** How many characters of an element's text a failure shows. */
export const MAX_REPORTED_TEXT = 40;

/** What the check that must fail adds to a page: a block wider than any phone viewport. */
export const TOO_WIDE_HTML =
  '<div style="width: 200vw; height: 1px" data-testid="too-wide"></div>';
