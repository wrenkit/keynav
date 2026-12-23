/** The manager address of one story, with the sidebar around it. */
export const MANAGER_PATH_PREFIX = '/?path=/story/';

/** The story the favicon test opens in the manager. */
export const START_STORY_ID = 'react-usekeynav--playground';

/** The favicon files, served from the root of the static build. */
export const FAVICON_SVG_PATH = '/favicon.svg';
export const FAVICON_PNG_PATH = '/favicon-32x32.png';

/** The content types the favicon files are served with. */
export const SVG_CONTENT_TYPE = 'image/svg+xml';
export const PNG_CONTENT_TYPE = 'image/png';

/** The icon links the manager page declares, in order. */
export const ICON_LINKS = [
  { type: SVG_CONTENT_TYPE, sizes: null, href: './favicon.svg' },
  { type: PNG_CONTENT_TYPE, sizes: '32x32', href: './favicon-32x32.png' },
];

/** The first bytes of every PNG file. */
export const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** The side of the square PNG fallback, in pixels. */
export const PNG_SIZE = 32;

/** Where the PNG header stores the width and the height, as big-endian 32-bit integers. */
export const PNG_WIDTH_OFFSET = 16;
export const PNG_HEIGHT_OFFSET = 20;

/** Storybook's own favicon colour, which must not be served any more. */
export const STORYBOOK_DEFAULT_FAVICON_COLOR = '#FF4785';

/** The palette of the favicon: the graphite keycap surface and the crisp blue focus ring. */
export const FAVICON_COLORS = ['#161b22', '#30363d', '#58a6ff'];

/**
 * Internal repository paths: a folder of the repository followed by a slash, not part of a
 * package name such as a scoped npm package.
 */
export const INTERNAL_PATH_PATTERN =
  /(^|[^A-Za-z0-9_@-])(src|e2e|scripts|\.storybook|dist)\//;
