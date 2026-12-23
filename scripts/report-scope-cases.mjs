/**
 * Which test cases cover each report scope, by repository file path. Only the report generator
 * reads this file: it turns each case's file into the scope keys the case covers, and writes those
 * keys to the public `tests.json` instead of the file path, so no repository path is published.
 */

const REACT_KEYNAV_TESTS = [
  'src/react/useKeynav/',
  'src/core/createKeynav/',
  'e2e/focusVisible/',
  'e2e/keyLegend/',
];

const LINEAR_TESTS = [
  'src/core/layouts/linear/',
  'src/test/integration/listNavigationSuite/',
];

/** Test file path prefixes, and axe checks as `<story file>#<story name>`, for each scope id. */
export const REPORT_SCOPE_TESTS = {
  keynavPlayground: {
    testFiles: [...REACT_KEYNAV_TESTS, 'e2e/playground/'],
    axeStories: ['src/react/useKeynav/story/useKeynav.stories.tsx#Playground'],
  },
  verticalList: {
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Vertical List'],
  },
  horizontalToolbar: {
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Horizontal Toolbar'],
  },
  grid: {
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/layouts/grid/',
      'src/test/integration/Grid/',
      'src/test/integration/gridSuite/',
      'e2e/gridPaging/',
    ],
    axeStories: [
      'src/react/useKeynav/story/showcases.stories.tsx#Grid',
      'src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Grid',
    ],
  },
  masonry: {
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/layouts/spatial/',
      'src/test/integration/Masonry/',
      'src/test/integration/masonrySuite/',
      'e2e/masonryWalk/',
    ],
    axeStories: [
      'src/react/useKeynav/story/useKeynav.stories.tsx#Masonry',
      'src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Spatial',
    ],
  },
  typeahead: {
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/typeahead/',
      'src/typeahead/',
      'src/test/integration/typeaheadSuite/',
      'e2e/typeahead/',
    ],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Typeahead'],
  },
  selection: {
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/selection/',
      'src/selection/',
      'src/keys/selectionKeys/',
      'src/test/integration/selectionSuite/',
    ],
    axeStories: [
      'src/react/useKeynav/story/showcases.stories.tsx#Selection',
      'src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Selection And Typeahead',
    ],
  },
  editing: {
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/editing/',
      'src/test/integration/editingSuite/',
    ],
    axeStories: ['src/react/useKeynav/story/useKeynav.stories.tsx#Editing'],
  },
  dynamicItems: {
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS, 'src/core/registry/'],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Dynamic Items'],
  },
  focusTrap: {
    testFiles: [
      'src/react/useFocusTrap/',
      'src/use-focus-trap/',
      'src/core/trap/',
      'src/trap/',
      'src/test/integration/dialogSuite/',
      'src/test/integration/DialogList/',
      'e2e/trapCycle/',
    ],
    axeStories: [
      'src/react/useFocusTrap/story/useFocusTrap.stories.tsx#Playground',
      'src/react/useFocusTrap/story/useFocusTrap.stories.tsx#Nested Dialogs',
    ],
  },
  coreLinear: {
    testFiles: ['src/core/createKeynav/', ...LINEAR_TESTS],
    axeStories: ['src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla List'],
  },
  coreGrid: {
    testFiles: [
      'src/core/createKeynav/',
      'src/core/layouts/grid/',
      'src/test/integration/Grid/',
      'src/test/integration/gridSuite/',
      'e2e/gridPaging/',
    ],
    axeStories: ['src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Grid'],
  },
  coreSpatial: {
    testFiles: [
      'src/core/createKeynav/',
      'src/core/layouts/spatial/',
      'src/test/integration/masonrySuite/',
      'e2e/masonryWalk/',
    ],
    axeStories: [
      'src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Spatial',
    ],
  },
  coreSelectionTypeahead: {
    testFiles: [
      'src/core/createKeynav/',
      'src/core/selection/',
      'src/selection/',
      'src/core/typeahead/',
      'src/typeahead/',
      'src/test/integration/selectionSuite/',
      'src/test/integration/typeaheadSuite/',
      'e2e/typeahead/',
    ],
    axeStories: [
      'src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla Selection And Typeahead',
    ],
  },
  coreFocusTrap: {
    testFiles: [
      'src/core/trap/',
      'src/trap/',
      'src/test/integration/dialogSuite/',
      'e2e/trapCycle/',
    ],
    axeStories: ['src/core/trap/story/createFocusTrap.stories.tsx#Vanilla Dialog Trap'],
  },
};

/** The separator between a story file and a story name in an axe check. */
const AXE_STORY_SEPARATOR = '#';

/** The runner whose cases are axe checks of one story each. */
const AXE_RUNNER = 'axe';

/**
 * The ids of the scopes a test case covers: for an axe check, the scopes that list that story;
 * for every other case, the scopes with a test file prefix that the case's file starts with.
 */
export function scopeKeysFor({ f: file, t: title, r: runner }) {
  return Object.entries(REPORT_SCOPE_TESTS)
    .filter(([, { testFiles, axeStories }]) =>
      runner === AXE_RUNNER
        ? axeStories.includes(file + AXE_STORY_SEPARATOR + title)
        : testFiles.some((prefix) => file.startsWith(prefix)),
    )
    .map(([id]) => id);
}

/** The build output folder, as test titles name its files, such as "dist/index.js". */
const BUILD_OUTPUT_PREFIX = /\bdist\//g;

/** A title or suite without the build output folder in front of its file names. */
function withoutBuildOutputPaths(text) {
  return text.replace(BUILD_OUTPUT_PREFIX, '');
}

/**
 * A recorded case as it is published: its file path is replaced by the scope keys it covers
 * (compact key k), the build output folder is dropped from its suite and title, and every other
 * field is kept as it was recorded.
 */
export function publishCase(recorded) {
  const { f, ...rest } = recorded;
  return {
    ...rest,
    s: withoutBuildOutputPaths(rest.s),
    t: withoutBuildOutputPaths(rest.t),
    k: scopeKeysFor(recorded),
  };
}
