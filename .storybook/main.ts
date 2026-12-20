import type { StorybookConfig } from '@storybook/react-vite';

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
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    resolve: { ...viteConfig.resolve, tsconfigPaths: true },
  }),
};

export default config;
