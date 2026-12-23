import { addons } from 'storybook/preview-api';
import {
  HASH_PREFIX,
  MAIN_BUTTON,
  MANAGER_PAGE,
  NAVIGATE_URL_EVENT,
  STORYBOOK_PATH_PREFIX,
} from './constants';
import type { LinkClick } from './types';

/** Whether a link goes to another page or story of this Storybook. */
export function isStorybookPath(href: string | undefined): href is string {
  return href !== undefined && href.startsWith(STORYBOOK_PATH_PREFIX);
}

/** Whether a link goes to a place inside the same page. */
export function isInPageLink(href: string | undefined): boolean {
  return href !== undefined && href.startsWith(HASH_PREFIX);
}

/**
 * The same Storybook link, written from the site root (`/?path=...`). The preview page is
 * `iframe.html`, so a link written as `?path=...` resolves to `iframe.html?path=...`, which is
 * the bare preview without the sidebar.
 */
export function toManagerHref(href: string): string {
  return MANAGER_PAGE + href;
}

/** Whether the page is drawn inside the preview frame of the Storybook manager. */
export function isInsideManager(): boolean {
  return window.parent !== window;
}

/**
 * Whether the browser handles the click itself: a new tab or window (Ctrl, Cmd or Shift), a
 * download (Alt), or a button other than the main one.
 */
export function isBrowserClick({
  button,
  altKey,
  ctrlKey,
  metaKey,
  shiftKey,
}: LinkClick): boolean {
  return button !== MAIN_BUTTON || altKey || ctrlKey || metaKey || shiftKey;
}

/** Asks the Storybook manager to show the page the link names, without reloading it. */
export function navigateManager(href: string): void {
  addons.getChannel().emit(NAVIGATE_URL_EVENT, href);
}
