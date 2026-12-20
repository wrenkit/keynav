import { Fragment } from 'react';
import type { KeyLegendProps } from './types';
import { LEGEND_NAME_SEPARATOR } from './constants';

/**
 * A table of keys per group, under a heading. It only shows what it is given: which groups, and
 * every word, come from the key legend content. Nothing in it can take focus, so it never adds a
 * stop to the tab order of the demo it sits under.
 */
export function KeyLegend({
  heading,
  storyName,
  keyColumn,
  behaviorColumn,
  alternativeSeparator,
  groups,
}: KeyLegendProps) {
  if (groups.length === 0) return null;

  return (
    <section
      className='key-legend'
      aria-label={
        storyName ? `${heading}${LEGEND_NAME_SEPARATOR}${storyName}` : heading
      }
    >
      <h2 className='key-legend__heading'>{heading}</h2>
      {groups.map(({ title, rows }) => (
        <table key={title} className='key-legend__table'>
          <caption className='key-legend__title'>{title}</caption>
          <thead>
            <tr>
              <th scope='col'>{keyColumn}</th>
              <th scope='col'>{behaviorColumn}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ keys, behavior }) => (
              <tr key={keys.join()}>
                <td className='key-legend__keys'>
                  {keys.map((key, index) => (
                    <Fragment key={key}>
                      {index > 0 && (
                        <span className='key-legend__separator'>
                          {alternativeSeparator}
                        </span>
                      )}
                      <kbd className='key-legend__key'>{key}</kbd>
                    </Fragment>
                  ))}
                </td>
                <td>{behavior}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </section>
  );
}
