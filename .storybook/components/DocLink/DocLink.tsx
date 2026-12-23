import type { MouseEvent } from 'react';
import { TOP_WINDOW } from './constants';
import type { DocLinkProps } from './types';
import {
  isBrowserClick,
  isInsideManager,
  navigateManager,
  toManagerHref,
} from './utils';

/**
 * A link to another page or story of the Storybook, for the hero buttons and the cards.
 *
 * The preview page sets `<base target="_parent">`, so a plain `<a href="?path=...">` replaces
 * the whole manager with the bare preview and the sidebar is gone. Inside the manager, a plain
 * click (or Enter on the focused link) asks the manager to navigate instead. The `href` points
 * at the manager page and opens in the top window, so Ctrl, Cmd, Shift and middle clicks open
 * the page with its sidebar. Outside the manager, the link is a normal link to the manager.
 */
export function DocLink({ href, className, children }: DocLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isInsideManager() || isBrowserClick(event)) return;
    event.preventDefault();
    navigateManager(href);
  };

  return (
    <a
      className={className}
      href={toManagerHref(href)}
      target={TOP_WINDOW}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}
