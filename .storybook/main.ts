import type { StorybookConfig } from '@storybook/react-vite';
import remarkGfm from 'remark-gfm';
import { readFileSync } from 'node:fs';
import rehypeTableScopes from './rehypeTableScopes';

/**
 * Storybook for the library. Stories live in each unit's `story/` folder; only the React
 * adapter has stories for now. The guide pages (introduction, API, keyboard, ARIA, WCAG) are
 * MDX files in `docs/`. Vite reads the same path aliases as `tsconfig.json`.
 */
const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: [
    { directory: './docs', files: '*.mdx' },
    {
      directory: '../src/react',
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
    resolve: { ...viteConfig.resolve, tsconfigPaths: true },
  }),
};

export default config;
