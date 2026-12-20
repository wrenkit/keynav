import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';

/** A link from one page of the documentation to another page or story of the Storybook. */
export interface DocLinkProps {
  /** Where the link goes, as the docs content writes it: `?path=/docs/<id>` or `?path=/story/<id>`. */
  href: string;
  className?: string;
  children?: ReactNode;
}

/** The MDX `a` element: every link written in the Markdown of a docs page. */
export type DocsAnchorProps = AnchorHTMLAttributes<HTMLAnchorElement>;

/** The part of a mouse click that decides whether the browser opens the link itself. */
export type LinkClick = Pick<
  MouseEvent<HTMLAnchorElement>,
  'button' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'
>;
