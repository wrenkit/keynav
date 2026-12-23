import coreDemos from '../../.storybook/content/coreDemos/coreDemos.json' with { type: 'json' };
import showcases from '../../.storybook/content/showcases/showcases.json' with { type: 'json' };

/** The labels of the React showcase stories, read from the content they render. */
export const showcaseContent = showcases;

/** The labels of the Core vanilla demos, read from the content they render. */
export const coreContent = coreDemos;
