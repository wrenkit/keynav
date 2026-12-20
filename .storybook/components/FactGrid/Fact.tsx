import type { FactProps } from './types';

/** One card in a FactGrid: a bold lead, an optional badge, and the explanation. */
export function Fact({ title, badge, tone = 'neutral', children }: FactProps) {
  return (
    <li className='doc-fact'>
      <span className='doc-fact__head'>
        <span className='doc-fact__title'>{title}</span>
        {badge && <span className={`doc-badge doc-badge--${tone}`}>{badge}</span>}
      </span>
      <span className='doc-fact__text'>{children}</span>
    </li>
  );
}
