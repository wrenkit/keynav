import type { StatGridProps } from './types';

/** A row of fact cards, such as the bundle size, the number of layouts or the supported React versions. */
export function StatGrid({ label, stats }: StatGridProps) {
  return (
    <ul className='doc-stats' aria-label={label}>
      {stats.map(({ value, label: statLabel, detail }) => (
        <li key={statLabel} className='doc-stat'>
          <span className='doc-stat__value'>{value}</span>
          <span className='doc-stat__label'>{statLabel}</span>
          {detail && <span className='doc-stat__detail'>{detail}</span>}
        </li>
      ))}
    </ul>
  );
}
