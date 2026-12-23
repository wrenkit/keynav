import type { Decorator } from '@storybook/react-vite';
import { STORY_VIEW_MODE, VISUALLY_HIDDEN_CLASS } from './constants';

/**
 * Puts a story shown on its own inside a `main` landmark with a visually hidden `h1` that names
 * the story. A story is one component on a bare page, so without this axe reports the
 * best-practice rules `landmark-one-main`, `page-has-heading-one` and `region`. The story itself
 * is rendered unchanged, and docs pages are left alone because they have their own heading.
 */
export const withStoryLandmarks: Decorator = (Story, { name, viewMode }) => {
  if (viewMode !== STORY_VIEW_MODE) return <Story />;

  return (
    <main>
      <h1 className={VISUALLY_HIDDEN_CLASS}>{name}</h1>
      <Story />
    </main>
  );
};
