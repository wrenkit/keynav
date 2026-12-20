import { DocsNavLinkKind } from './types';
import type { DocsNavLink } from './types';

/** The docs page Gegham was on when the sidebar disappeared. */
export const API_DOCS_ID = 'docs-api--docs';

/** The manager address of one docs page or story, with the sidebar around it. */
export const MANAGER_PATH_PREFIX = '/?path=';

/** The Storybook sidebar, which lists the docs pages and the stories. */
export const SIDEBAR = '#storybook-explorer-menu';

/** The preview frame the manager draws the current page in. */
export const PREVIEW_IFRAME = '#storybook-preview-iframe';

/** The page title of a docs page, inside the preview frame. */
export const DOCS_HEADING = '.doc-hero__title';

/** The visually hidden `h1` that names a story shown on its own (`StoryLandmarks` decorator). */
export const STORY_HEADING = '.sb-story-landmarks__title';

/** Where each kind of internal link is found inside the docs content. */
export const LINK_CONTAINERS: Record<DocsNavLinkKind, string> = {
  [DocsNavLinkKind.HeroButton]: '.doc-hero__actions',
  [DocsNavLinkKind.Card]: '.doc-cards',
  [DocsNavLinkKind.Markdown]: '#storybook-docs',
};

/**
 * The internal links the checks click: the three hero buttons of the API page, the hero buttons
 * and cards of the introduction, and the Markdown links of the introduction and the API page.
 */
export const DOCS_NAV_LINKS: DocsNavLink[] = [
  {
    from: API_DOCS_ID,
    kind: DocsNavLinkKind.HeroButton,
    name: 'useKeynav docs',
    to: 'react-usekeynav--docs',
    heading: 'useKeynav',
  },
  {
    from: API_DOCS_ID,
    kind: DocsNavLinkKind.HeroButton,
    name: 'useFocusTrap docs',
    to: 'react-usefocustrap--docs',
    heading: 'useFocusTrap',
  },
  {
    from: API_DOCS_ID,
    kind: DocsNavLinkKind.HeroButton,
    name: 'Entry point map',
    to: 'docs-introduction--docs',
    heading: '@wrenkit/keynav',
  },
  {
    from: API_DOCS_ID,
    kind: DocsNavLinkKind.Markdown,
    name: 'useKeynav',
    to: 'react-usekeynav--docs',
    heading: 'useKeynav',
  },
  {
    from: 'docs-introduction--docs',
    kind: DocsNavLinkKind.HeroButton,
    name: 'Get started',
    to: 'docs-getting-started--docs',
    heading: 'Getting started',
  },
  {
    from: 'docs-introduction--docs',
    kind: DocsNavLinkKind.Card,
    name: 'Playground',
    to: 'react-usekeynav--playground',
    heading: 'Playground',
  },
  {
    from: 'docs-introduction--docs',
    kind: DocsNavLinkKind.Markdown,
    name: 'Keyboard',
    to: 'docs-keyboard--docs',
    heading: 'Keyboard',
  },
];
