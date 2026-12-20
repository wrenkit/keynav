import type { FactGridProps } from './types';

/** A responsive grid of short fact cards, so a list of rules or behaviors can be scanned instead of read as prose. */
export function FactGrid({ label, children }: FactGridProps) {
  return (
    <ul className='doc-facts' aria-label={label}>
      {children}
    </ul>
  );
}
