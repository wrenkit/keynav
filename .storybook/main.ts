import type { StorybookConfig } from '@storybook/react-vite';
import remarkGfm from 'remark-gfm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rehypeTableScopes from './rehypeTableScopes';

/** One level of the sidebar order: names, each optionally followed by the order of its children. */
type StorySortOrder = (string | StorySortOrder)[];

/**
 * The sidebar order: the guide pages first, in reading order, then the React demos, then the
 * framework-agnostic Core demos. Storybook 11 sorts the story index on the server, from
 * `storySorts` in `main.ts`; `parameters.options.storySort` in the preview is no longer read.
 */
const STORY_ORDER: StorySortOrder = [
  'Docs',
  [
    'Introduction',
    'Getting started',
    'Keyboard',
    'API',
    'ARIA',
    'WCAG',
    'SSR and frameworks',
  ],
  'React',
  [
    'useKeynav',
    [
      'Docs',
      'Playground',
      'Vertical List',
      'Horizontal Toolbar',
      'Grid',
      'Masonry',
      'Typeahead',
      'Selection',
      'Editing',
      'Dynamic Items',
    ],
    'useFocusTrap',
    ['Docs', 'Playground', 'Nested Dialogs'],
  ],
  'Core',
  ['createKeynav', ['Docs', '*'], 'createFocusTrap', ['Docs', '*']],
];

/**
 * Storybook for the library. Stories live in each unit's `story/` folder; only the React
 * adapter has stories for now. The guide pages (introduction, API, keyboard, ARIA, WCAG) are
 * MDX files in `docs/`. Vite reads the same path aliases as `tsconfig.json`.
 */
const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  // Served from the site root: the favicon files replace Storybook's default favicon.
  staticDirs: ['./public'],
  storySorts: [{ order: STORY_ORDER, includeNames: true }],
  stories: [
    { directory: './docs', files: '*.mdx' },
    {
      directory: '../src/react',
      files: '**/story/*.@(stories.tsx|doc.mdx)',
    },
    {
      directory: '../src/core',
      files: '**/story/*.@(stories.tsx|doc.mdx)',
    },
  ],
  addons: [
    {
      name: '@storybook/addon-docs',
      options: {
        // Markdown tables are GitHub Flavored Markdown. Without this plugin they render as
        // paragraphs of pipe characters.
        mdxPluginOptions: {
          mdxCompileOptions: {
            remarkPlugins: [remarkGfm],
            rehypePlugins: [rehypeTableScopes],
          },
        },
      },
    },
    '@storybook/addon-a11y',
  ],
  // The manager page head: recolours Storybook's gold docs icons in the sidebar to the blue accent.
  managerHead: (head = '') =>
    `${head}${readFileSync(new URL('./manager-head.html', import.meta.url), 'utf8')}`,
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    resolve: {
      ...viteConfig.resolve,
      tsconfigPaths: true,
      // Exact aliases for the entry folders. Vite's tsconfig path resolver
      // matches them from some importers, so the Storybook demos could not import them.
      alias: [
        {
          find: /^@content\/(.*)$/,
          replacement: `${fileURLToPath(new URL('./content', import.meta.url))}/$1`,
        },
        {
          find: /^@core\/(.*)$/,
          replacement: `${fileURLToPath(new URL('../src/core', import.meta.url))}/$1`,
        },
        {
          find: /^@keys\/(.*)$/,
          replacement: `${fileURLToPath(new URL('../src/keys', import.meta.url))}/$1`,
        },
        {
          find: /^@trap$/,
          replacement: fileURLToPath(new URL('../src/trap/index.ts', import.meta.url)),
        },
        {
          find: /^@spatial$/,
          replacement: fileURLToPath(
            new URL('../src/spatial/index.ts', import.meta.url),
          ),
        },
        {
          find: /^@typeahead$/,
          replacement: fileURLToPath(
            new URL('../src/typeahead/index.ts', import.meta.url),
          ),
        },
        {
          find: /^@selection$/,
          replacement: fileURLToPath(
            new URL('../src/selection/index.ts', import.meta.url),
          ),
        },
      ],
    },
  }),
};

export default config;
