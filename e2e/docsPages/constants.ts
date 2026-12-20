import type { DocsPage } from './types';

/**
 * The pages of the documentation, in the order the sidebar shows them (`storySort` in
 * `.storybook/preview.ts` sets it): the id of each docs entry in the story index and the title its page opens with.
 */
export const DOCS_PAGES: DocsPage[] = [
  { id: 'docs-introduction--docs', heading: '@wrenkit/keynav' },
  { id: 'docs-getting-started--docs', heading: 'Getting started' },
  { id: 'docs-api--docs', heading: 'API' },
  { id: 'docs-keyboard--docs', heading: 'Keyboard' },
  { id: 'docs-aria--docs', heading: 'ARIA roles' },
  { id: 'docs-wcag--docs', heading: 'WCAG 2.1 mapping' },
  { id: 'docs-ssr-and-frameworks--docs', heading: 'SSR and frameworks' },
];

/** Where a docs page puts its content. Everything the checks read is inside it. */
export const DOCS_ROOT = '#storybook-docs';

/** The query parameter Storybook links use to name the page they go to, like `/docs/<id>`. */
export const PATH_PARAM = 'path';

/** The prefixes of that parameter value for a docs page and for a story. */
export const PATH_PREFIXES: string[] = ['/docs/', '/story/'];

/** The protocols of a link that leaves the Storybook. These are counted, not fetched. */
export const EXTERNAL_PROTOCOLS: string[] = ['http:', 'https:'];

/** The axe-core script injected into the page to run it there, relative to the repository. */
export const AXE_SCRIPT_PATH = 'node_modules/axe-core/axe.min.js';

/** What the check that must fail adds to a page: a link to a page that does not exist. */
export const BROKEN_LINK_HTML = '<a href="?path=/docs/docs-missing--docs">missing</a>';

/** What the check that must fail adds to a page: an image with no text alternative. */
export const BAD_IMAGE_HTML =
  '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="10" height="10">';

/**
 * Parts of a docs page that Storybook draws and this repository does not write, so they are not
 * checked: the Controls table of the hook pages. Its toggle labels fail the contrast rule and its
 * object editor fails the list rule. The pages' own text, tables and demos are all checked.
 */
export const AXE_EXCLUDED_DOCS_SELECTORS: string[] = ['.docblock-argstable'];
