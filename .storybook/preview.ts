import type { Preview } from '@storybook/react-vite';
import { checkAxeViolations, runAxe } from '../src/test/axeReport';
import { withKeyLegend } from './decorators/KeyLegend';
import { keynavTheme } from './theme';
import './preview.css';
import './components/shared.css';
import './components/components.css';

/** The value the Storybook Vitest addon sets in `VITEST_STORYBOOK` when Vitest is run directly. */
const STANDALONE_RUN = 'false';

/** The sidebar order: the guide pages first, in reading order, then the live demos. */
const STORY_ORDER: (string | string[])[] = [
  'Docs',
  [
    'Introduction',
    'Getting started',
    'API',
    'Keyboard',
    'ARIA',
    'WCAG',
    'SSR and frameworks',
  ],
  'React',
];

/**
 * When Vitest runs the stories directly (`npm run test:a11y`), every story is checked after it
 * renders: axe runs on the page, any serious or critical violation fails the story, and the rest
 * is written to the log. In the Storybook UI the a11y panel is the only report and nothing fails.
 */
const preview: Preview = {
  parameters: {
    options: { storySort: { order: STORY_ORDER } },
    docs: { theme: keynavTheme },
  },
  decorators: [withKeyLegend],
  afterEach: async ({ id }) => {
    if (import.meta.env.VITEST_STORYBOOK !== STANDALONE_RUN) return;
    checkAxeViolations(id, await runAxe(), (message) => console.warn(message));
  },
};

export default preview;
