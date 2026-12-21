/**
 * What the bottom report panels show for one story: the export paths it uses, the benchmark
 * operations that exercise it. A story sets it as
 * `parameters.reportScope`; the panels read it with `useParameter`. Which test cases cover a scope
 * is decided when the reports are generated (`scripts/report-scope-cases.mjs`), so no
 * repository file path is published.
 */
export interface ReportScope {
  /** Name of the playground or entry point, shown in the panel header. */
  label: string;
  /** Export paths, as size-limit names them. */
  paths: string[];
  /** Benchmark ids from `performance.json`. */
  benchmarks: string[];
  /** The scope's key, which the generated test cases list when they cover this scope. */
  id: string;
}

export const REPORT_SCOPES: Record<string, ReportScope> = {
  keynavPlayground: {
    id: 'keynavPlayground',
    label: 'useKeynav Playground',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear', 'grid', 'spatial', 'typeahead'],
  },
  verticalList: {
    id: 'verticalList',
    label: 'useKeynav Vertical List',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
  },
  horizontalToolbar: {
    id: 'horizontalToolbar',
    label: 'useKeynav Horizontal Toolbar',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
  },
  grid: {
    id: 'grid',
    label: 'useKeynav Grid',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['grid'],
  },
  masonry: {
    id: 'masonry',
    label: 'useKeynav Masonry',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/spatial'],
    benchmarks: ['spatial'],
  },
  typeahead: {
    id: 'typeahead',
    label: 'useKeynav Typeahead',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/typeahead'],
    benchmarks: ['typeahead'],
  },
  selection: {
    id: 'selection',
    label: 'useKeynav Selection',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/selection'],
    benchmarks: ['linear'],
  },
  editing: {
    id: 'editing',
    label: 'useKeynav Editing',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
  },
  dynamicItems: {
    id: 'dynamicItems',
    label: 'useKeynav Dynamic Items',
    paths: ['@wrenkit/keynav', '@wrenkit/keynav/core'],
    benchmarks: ['linear'],
  },
  focusTrap: {
    id: 'focusTrap',
    label: 'useFocusTrap',
    paths: ['@wrenkit/keynav/use-focus-trap', '@wrenkit/keynav/trap'],
    benchmarks: ['trap'],
  },
  coreLinear: {
    id: 'coreLinear',
    label: 'Core createKeynav',
    paths: ['@wrenkit/keynav/core'],
    benchmarks: ['linear'],
  },
  coreGrid: {
    id: 'coreGrid',
    label: 'Core createKeynav grid',
    paths: ['@wrenkit/keynav/core'],
    benchmarks: ['grid'],
  },
  coreSpatial: {
    id: 'coreSpatial',
    label: 'Core createKeynav spatial',
    paths: ['@wrenkit/keynav/core', '@wrenkit/keynav/spatial'],
    benchmarks: ['spatial'],
  },
  coreSelectionTypeahead: {
    id: 'coreSelectionTypeahead',
    label: 'Core createKeynav selection and typeahead',
    paths: [
      '@wrenkit/keynav/core',
      '@wrenkit/keynav/selection',
      '@wrenkit/keynav/typeahead',
    ],
    benchmarks: ['linear', 'typeahead'],
  },
  coreFocusTrap: {
    id: 'coreFocusTrap',
    label: 'Core createFocusTrap',
    paths: ['@wrenkit/keynav/trap'],
    benchmarks: ['trap'],
  },
};
