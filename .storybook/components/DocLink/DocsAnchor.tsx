import type { MouseEvent } from 'react';
import { BLANK_TARGET, SAME_FRAME, TOP_WINDOW } from './constants';
import type { DocsAnchorProps } from './types';
import {
  isBrowserClick,
  isInPageLink,
  isInsideManager,
  isStorybookPath,
  navigateManager,
  toManagerHref,
} from './utils';

/**
 * The MDX `a` element. A plain click on a link to another Storybook page already navigates the
 * manager, because Storybook handles it, but the link itself resolved to `iframe.html?path=...`,
 * so a Ctrl, Cmd or middle click opened the bare preview without the sidebar. Such links now
 * point at the manager page and open in the top window. Other links keep their own behaviour:
 * in-page links stay in the preview, and links to other sites are left as written.
 */
export function DocsAnchor({
  href,
  target,
  onClick,
  children,
  ...rest
}: DocsAnchorProps) {
  if (!isStorybookPath(href) || target === BLANK_TARGET) {
    return (
      <a
        {...rest}
        href={href}
        target={isInPageLink(href) ? SAME_FRAME : target}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || !isInsideManager() || isBrowserClick(event)) return;
    event.preventDefault();
    navigateManager(href);
  };

  return (
    <a {...rest} href={toManagerHref(href)} target={TOP_WINDOW} onClick={handleClick}>
      {children}
    </a>
  );
}
