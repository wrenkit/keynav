import type { EntryMapProps } from './types';

/** The package's entry points as a stack of rows: the import path, what it exports and when to use it. */
export function EntryMap({ label, items, kindLabels }: EntryMapProps) {
  return (
    <ul className='doc-map' aria-label={label}>
      {items.map(({ entry, exports, use, kind }) => (
        <li key={entry} className={`doc-map__row doc-map__row--${kind}`}>
          <code className='doc-map__entry'>{entry}</code>
          <span className='doc-map__exports'>{exports}</span>
          <span className='doc-map__use'>{use}</span>
          <span className={`doc-badge doc-badge--${kind}`}>{kindLabels[kind]}</span>
        </li>
      ))}
    </ul>
  );
}
