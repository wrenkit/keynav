import { Fragment } from 'react';
import { Keycap } from '@reports/components/Keycap';
import type { KeyLegendProps } from './types';
import { LEGEND_NAME_SEPARATOR } from './constants';

/**
 * A card of keys above a demo: a header bar with the heading and a short subtitle, then one
 * titled section per group, each group a full-width row of its own, with a list of rows of key
 * caps on one side and what they do on the other. Each key or combination is drawn by Keycap,
 * with key symbols and both platforms where a modifier differs. It only shows what it is given:
 * which groups, and every word, come from the key legend content. Nothing in it can take focus,
 * so it never adds a stop to the tab order of the demo it sits above.
 */
export function KeyLegend({
  heading,
  storyName,
  subtitle,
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
      <header className='key-legend__header'>
        <h2 className='key-legend__heading'>{heading}</h2>
        {subtitle && <p className='key-legend__subtitle'>{subtitle}</p>}
      </header>
      <div className='key-legend__groups'>
        {groups.map(({ title, rows }) => (
          <section key={title} className='key-legend__group' aria-label={title}>
            <h3 className='key-legend__title'>{title}</h3>
            <ul className='key-legend__rows'>
              {rows.map(({ keys, behavior }) => (
                <li key={keys.join()} className='key-legend__row'>
                  <span className='key-legend__keys'>
                    {keys.map((key, index) => (
                      <Fragment key={key}>
                        {index > 0 && (
                          <span className='key-legend__separator'>
                            {alternativeSeparator}
                          </span>
                        )}
                        <Keycap keys={key} />
                      </Fragment>
                    ))}
                  </span>
                  <span className='key-legend__behavior'>{behavior}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  );
}
