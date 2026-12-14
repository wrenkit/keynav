/** Where `npm run build-storybook` writes the static build the browsers are pointed at. */
export const STORYBOOK_STATIC_DIR = 'storybook-static';

/** The port the static build is served on while the tests run. */
export const PREVIEW_PORT = 6107;

/** The file in the static build that lists every story and doc page. */
export const STORY_INDEX_FILE = 'index.json';

/** The `type` of an entry in the story index that is a story (the others are doc pages). */
export const STORY_ENTRY_TYPE = 'story';

/** The `type` of an entry in the story index that is a docs page. */
export const DOCS_ENTRY_TYPE = 'docs';

/** The page that renders one story on its own, without the Storybook manager around it. */
export const STORY_PAGE = 'iframe.html';

/** A point inside the page margin, on no element. Clicking it puts the next Tab at the top. */
export const BLANK_AREA = { x: 1, y: 1 };

/** The prefix Storybook puts on a boolean arg in the URL. */
export const BOOLEAN_ARG_PREFIX = '!';
