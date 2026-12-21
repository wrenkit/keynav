/** The manager URL prefix of a story, before its id. */
export const MANAGER_PATH_PREFIX = '/?path=/story/';

/** The bottom panel tab that lists the recorded test cases. */
export const TEST_RESULTS_TAB = /^Test Results/;

/** Stories whose Test Results panel is checked, one per entry point. */
export const PANEL_STORY_IDS: string[] = [
  'react-usekeynav--playground',
  'react-usefocustrap--playground',
  'core-createkeynav--vanilla-selection-and-typeahead',
  'core-createfocustrap--vanilla-dialog-trap',
];

/**
 * Internal repository paths: a folder of the repository followed by a slash, not part of a
 * package name such as a scoped npm package.
 */
export const INTERNAL_PATH_PATTERN =
  /(^|[^A-Za-z0-9_@-])(src|e2e|scripts|\.storybook|dist)\//;
