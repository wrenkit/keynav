import { configDefaults, defineConfig } from 'vitest/config';

/** Where unit tests live: the library, and the units that support Storybook. */
const UNIT_TESTS = ['src/**/*.test.{ts,tsx}', '.storybook/**/*.test.{ts,tsx}'];

/** Tests that must run with no `window` or `document`: they render on the server. */
const SERVER_TESTS = 'src/**/*.server.test.{ts,tsx}';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/test/**',
        'src/**/*.test.{ts,tsx}',
        'src/**/story/**',
        'src/**/*.d.ts',
      ],
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'dom',
          environment: 'jsdom',
          setupFiles: ['src/test/setup'],
          include: UNIT_TESTS,
          exclude: [...configDefaults.exclude, SERVER_TESTS],
        },
      },
      {
        // No DOM at all and no setup file, so a server render cannot lean on either.
        extends: true,
        test: {
          name: 'server',
          environment: 'node',
          include: [SERVER_TESTS],
        },
      },
    ],
  },
});
