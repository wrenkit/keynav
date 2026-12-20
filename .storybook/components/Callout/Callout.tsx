import type { CalloutProps } from './types';

/** A tinted box for a tip, a note or a warning, with a bold title and the text under it. */
export function Callout({ tone = 'info', title, children }: CalloutProps) {
  return (
    <div className={`doc-callout doc-callout--${tone}`}>
      <p className='doc-callout__title'>{title}</p>
      <div className='doc-callout__body'>{children}</div>
    </div>
  );
}
