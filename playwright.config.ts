import { defineConfig, devices } from '@playwright/test';
import { PREVIEW_PORT, STORYBOOK_STATIC_DIR } from './e2e/storybook';

const baseURL = `http://localhost:${PREVIEW_PORT}`;

/**
 * The keyboard pass: real Chromium, Firefox and WebKit against the static Storybook build
 * (`npm run build-storybook` first). One worker, so the specs run one at a time per browser.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: { baseURL },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npx vite preview --outDir ${STORYBOOK_STATIC_DIR} --port ${PREVIEW_PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: true,
  },
});
