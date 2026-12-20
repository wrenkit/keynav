import { useLayoutEffect, useRef } from 'react';
import { KeynavLayout, useKeynav } from '@react';
import { getSpatialTargetId } from '@spatial';
import { stubFixtureBoxes } from '@test/fixtureBoxes';
import { ITEM_ID_ATTRIBUTE } from '../keyboardSession';
import type { MasonryProps } from './types';
import { collectTiles } from './utils';

/**
 * A masonry wall: tiles of different sizes in a toolbar, navigated with the spatial layout.
 * jsdom measures nothing, so the component reports the fixture boxes for its tiles, and puts the
 * real `getBoundingClientRect` back when it unmounts.
 */
export function Masonry({ label, items, boxes, ...options }: MasonryProps) {
  const wall = useRef<HTMLDivElement>(null);
  const nav = useKeynav({
    ...options,
    layout: KeynavLayout.Spatial,
    spatialHandler: getSpatialTargetId,
    ids: items.map(({ id }) => id),
    disabledIds: items.filter(({ disabled }) => disabled).map(({ id }) => id),
  });

  useLayoutEffect(() => {
    if (!wall.current) return undefined;
    return stubFixtureBoxes(boxes, collectTiles(wall.current));
  }, [boxes, items]);

  return (
    <div ref={wall}>
      <div
        role='toolbar'
        aria-label={label}
        dir={options.rtl ? 'rtl' : undefined}
        {...nav.containerProps}
      >
        {items.map(({ id, label: tileLabel, disabled }) => (
          <button
            key={id}
            type='button'
            disabled={disabled}
            {...{ [ITEM_ID_ATTRIBUTE]: id }}
            {...nav.getItemProps(id)}
          >
            {tileLabel}
          </button>
        ))}
      </div>
    </div>
  );
}
