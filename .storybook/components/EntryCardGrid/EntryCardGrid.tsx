import { DocLink } from '../DocLink';
import type { EntryCardGridProps } from './types';

/** A grid of clickable cards that lead to the guide pages and the live demos. */
export function EntryCardGrid({ label, cards }: EntryCardGridProps) {
  return (
    <ul className='doc-cards' aria-label={label}>
      {cards.map(({ href, title, description, tag }) => (
        <li key={href} className='doc-card'>
          {tag && <span className='doc-card__tag'>{tag}</span>}
          <DocLink className='doc-card__link' href={href}>
            {title}
          </DocLink>
          <span className='doc-card__description'>{description}</span>
        </li>
      ))}
    </ul>
  );
}
