/**
 * What the bottom report panels show for one story: the export paths it uses, the benchmark
 * operations that exercise it, and the test files that cover it. A story sets it as
 * `parameters.reportScope`; the panels read it with `useParameter`.
 */
export interface ReportScope {
  /** Name of the playground or entry point, shown in the panel header. */
  label: string;
  /** Export paths, as size-limit names them. */
  paths: string[];
  /** Benchmark ids from `performance.json`. */
  benchmarks: string[];
  /** Test file path prefixes, relative to the repository root. */
  testFiles: string[];
  /**
   * Axe checks that belong to this scope, as `<story file>#<story name>`. The axe run tests every story of a
   * file, and one file holds several stories, so the file alone cannot tell them apart.
   */
  axeStories: string[];
}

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

export const REPORT_SCOPES: Record<string, ReportScope> = {
  keynavPlayground: {
    label: 'useKeynav Playground',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear', 'grid', 'spatial', 'typeahead'],
    testFiles: [...REACT_KEYNAV_TESTS, 'e2e/playground/'],
    axeStories: ['src/react/useKeynav/story/useKeynav.stories.tsx#Playground'],
  },
  verticalList: {
    label: 'useKeynav Vertical List',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Vertical List'],
  },
  horizontalToolbar: {
    label: 'useKeynav Horizontal Toolbar',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Horizontal Toolbar'],
  },
  grid: {
    label: 'useKeynav Grid',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['grid'],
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
    label: 'useKeynav Masonry',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/spatial'],
    benchmarks: ['spatial'],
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
    label: 'useKeynav Typeahead',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/typeahead'],
    benchmarks: ['typeahead'],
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
    label: 'useKeynav Selection',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/selection'],
    benchmarks: ['linear'],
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
    label: 'useKeynav Editing',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
    testFiles: [
      ...REACT_KEYNAV_TESTS,
      'src/core/editing/',
      'src/test/integration/editingSuite/',
    ],
    axeStories: ['src/react/useKeynav/story/useKeynav.stories.tsx#Editing'],
  },
  dynamicItems: {
    label: 'useKeynav Dynamic Items',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
    testFiles: [...REACT_KEYNAV_TESTS, ...LINEAR_TESTS, 'src/core/registry/'],
    axeStories: ['src/react/useKeynav/story/showcases.stories.tsx#Dynamic Items'],
  },
  focusTrap: {
    label: 'useFocusTrap',
    paths: ['@wrenkit/keynav/use-focus-trap', '@wrenkit/keynav/trap'],
    benchmarks: ['trap'],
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
    label: 'Core createKeynav',
    paths: ['@wrenkit/keynav/core'],
    benchmarks: ['linear'],
    testFiles: ['src/core/createKeynav/', ...LINEAR_TESTS],
    axeStories: ['src/core/createKeynav/story/createKeynav.stories.tsx#Vanilla List'],
  },
  coreGrid: {
    label: 'Core createKeynav grid',
    paths: ['@wrenkit/keynav/core'],
    benchmarks: ['grid'],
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
    label: 'Core createKeynav spatial',
    paths: ['@wrenkit/keynav/core', '@wrenkit/keynav/spatial'],
    benchmarks: ['spatial'],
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
    label: 'Core createKeynav selection and typeahead',
    paths: [
      '@wrenkit/keynav/core',
      '@wrenkit/keynav/selection',
      '@wrenkit/keynav/typeahead',
    ],
    benchmarks: ['linear', 'typeahead'],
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
    label: 'Core createFocusTrap',
    paths: ['@wrenkit/keynav/trap'],
    benchmarks: ['trap'],
    testFiles: [
      'src/core/trap/',
      'src/trap/',
      'src/test/integration/dialogSuite/',
      'e2e/trapCycle/',
    ],
    axeStories: ['src/core/trap/story/createFocusTrap.stories.tsx#Vanilla Dialog Trap'],
  },
};
