import { Fragment } from 'react';
import type { SizeChartProps } from './types';
import { budgetShare, formatBytes, splitEntryName } from './utils';

/**
 * A horizontal bar chart of each entry point's gzipped size against its size budget. It is a real
 * table, so a screen reader reads every number, and each bar repeats the same share visually.
 */
export function SizeChart({ caption, entries, labels, note }: SizeChartProps) {
  return (
    <figure className='doc-chart'>
      <table className='doc-chart__table'>
        <caption className='doc-chart__caption'>{caption}</caption>
        <thead>
          <tr>
            <th scope='col'>{labels.entry}</th>
            <th scope='col' className='doc-chart__bar-heading'>
              {labels.usage}
            </th>
            <th scope='col' className='doc-chart__number'>
              {labels.size}
            </th>
            <th scope='col' className='doc-chart__number'>
              {labels.budget}
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map(({ entry, size, limit }) => {
            const share = budgetShare(size, limit);
            return (
              <tr key={entry}>
                <th scope='row'>
                  <code>
                    {splitEntryName(entry).map((part, index) => (
                      <Fragment key={part}>
                        {index > 0 ? <wbr /> : null}
                        {part}
                      </Fragment>
                    ))}
                  </code>
                </th>
                <td className='doc-chart__bar-cell'>
                  <span className='doc-chart__track' aria-hidden='true'>
                    <span className='doc-chart__bar' style={{ width: `${share}%` }} />
                  </span>
                  <span className='doc-chart__share'>{share}%</span>
                </td>
                <td className='doc-chart__number'>{formatBytes(size)}</td>
                <td className='doc-chart__number'>{formatBytes(limit)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption className='doc-chart__note'>{note}</figcaption>
    </figure>
  );
}
