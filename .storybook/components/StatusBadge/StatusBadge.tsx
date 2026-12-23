import type { StatusBadgeProps } from './types';

/** A small pill that marks a status, such as "Supported" or "Yours to provide". */
export function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps) {
  return <span className={`doc-badge doc-badge--${tone}`}>{children}</span>;
}
