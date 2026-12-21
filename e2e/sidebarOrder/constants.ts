/** The manager address of one story or docs page, with the sidebar around it. */
export const MANAGER_PATH_PREFIX = '/?path=/story/';

/** The story the sidebar order test opens. */
export const START_STORY_ID = 'react-usekeynav--playground';

/** The Storybook sidebar. */
export const SIDEBAR = '#storybook-explorer-menu';

/** Components whose children are collapsed until they are opened. */
export const COLLAPSED_COMPONENT_IDS = [
  'react-usefocustrap',
  'core-createkeynav',
  'core-createfocustrap',
];

/**
 * Every sidebar entry, in the order it is shown: the guide pages in reading order, then the
 * React demos, then the framework-agnostic Core demos.
 */
export const SIDEBAR_ORDER = [
  'docs',
  'docs-introduction--docs',
  'docs-getting-started--docs',
  'docs-keyboard--docs',
  'docs-api--docs',
  'docs-aria--docs',
  'docs-wcag--docs',
  'docs-ssr-and-frameworks--docs',
  'react',
  'react-usekeynav',
  'react-usekeynav--docs',
  'react-usekeynav--playground',
  'react-usekeynav--vertical-list',
  'react-usekeynav--horizontal-toolbar',
  'react-usekeynav--grid',
  'react-usekeynav--masonry',
  'react-usekeynav--typeahead',
  'react-usekeynav--selection',
  'react-usekeynav--editing',
  'react-usekeynav--dynamic-items-story',
  'react-usefocustrap',
  'react-usefocustrap--docs',
  'react-usefocustrap--playground',
  'react-usefocustrap--nested-dialogs-story',
  'core',
  'core-createkeynav',
  'core-createkeynav--docs',
  'core-createkeynav--vanilla-list',
  'core-createkeynav--vanilla-grid',
  'core-createkeynav--vanilla-spatial',
  'core-createkeynav--vanilla-selection-and-typeahead',
  'core-createfocustrap',
  'core-createfocustrap--docs',
  'core-createfocustrap--vanilla-dialog-trap',
];

/** A viewport tall enough for the sidebar to draw every row at once. */
export const TALL_VIEWPORT = { width: 1440, height: 2400 };
