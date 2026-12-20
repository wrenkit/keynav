/** One page of the documentation. */
export interface DocsPage {
  /** The id of its entry in the story index. */
  id: string;
  /** The text of its first heading. */
  heading: string;
}

/** One link on a docs page, as the browser resolved it. */
export interface PageLink {
  /** The `href` as written in the page. */
  written: string;
  /** The full address the browser resolves it to. */
  resolved: string;
  /** Whether it starts with `#`, so it points into the page itself. */
  inPage: boolean;
  /** For an in-page link, whether an element has the id it names. */
  targetExists: boolean;
}

/** The result of checking the links of one page. */
export interface LinkReport {
  /** Links that point nowhere, each as a line that says what is wrong. */
  broken: string[];
  /** How many links leave the Storybook. They are not fetched here. */
  external: number;
}
