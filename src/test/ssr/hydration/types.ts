import type { ReactElement } from 'react';
import type { Root } from 'react-dom/client';

/** What a test needs to know about one hydration. */
export interface HydrationRun {
  /** The element the server markup was put in. */
  container: HTMLElement;
  root: Root;
  /** The markup the server produced, before hydration. */
  html: string;
  /** Every element of the server markup, as it was before React touched it. */
  serverElements: Element[];
  /** Everything React sent to `console.error` and `console.warn` while it hydrated. */
  logs: string[];
  /** The errors React recovered from, which it reports for a mismatch it had to repair. */
  recoverableErrors: unknown[];
}

/** Builds the element to render, after the modules it needs were loaded for the server. */
export type LoadElement = () => Promise<ReactElement>;
