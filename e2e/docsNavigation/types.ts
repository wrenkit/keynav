/** One internal link of a docs page that the navigation checks click. */
export interface DocsNavLink {
  /** The id of the docs page the link is on. */
  from: string;
  /** How the link is drawn on the page. */
  kind: DocsNavLinkKind;
  /** The accessible name of the link. */
  name: string;
  /** The id of the docs page or story the link leads to. */
  to: string;
  /** The text of the first heading of the page it leads to. */
  heading: string;
}

/** Where an internal link is written: a hero button, a card, or a Markdown link in the text. */
export enum DocsNavLinkKind {
  HeroButton = 'hero button',
  Card = 'card',
  Markdown = 'markdown link',
}
