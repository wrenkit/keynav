import { DocLink } from '../DocLink';
import type { DocHeroProps } from './types';

/**
 * The banner at the top of a guide page: an optional eyebrow, the page title as the only `h1`,
 * a one-paragraph lead, and quick links to the pages a reader most often wants next.
 */
export function DocHero({
  eyebrow,
  title,
  lead,
  actions = [],
  compact = false,
}: DocHeroProps) {
  return (
    <header className={compact ? 'doc-hero doc-hero--compact' : 'doc-hero'}>
      {eyebrow && <p className='doc-hero__eyebrow'>{eyebrow}</p>}
      <h1 className='doc-hero__title'>{title}</h1>
      <p className='doc-hero__lead'>{lead}</p>
      {actions.length > 0 && (
        <p className='doc-hero__actions'>
          {actions.map(({ href, label, primary }) => (
            <DocLink
              key={href}
              className={primary ? 'doc-button doc-button--primary' : 'doc-button'}
              href={href}
            >
              {label}
            </DocLink>
          ))}
        </p>
      )}
    </header>
  );
}
