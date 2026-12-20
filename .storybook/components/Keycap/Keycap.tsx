import { Fragment } from 'react';
import { KEY_SEPARATOR } from './constants';
import type { KeycapProps } from './types';

/** Draws a key or a key combination as keycaps, so "Shift+Arrow" reads as two keys. */
export function Keycap({ keys }: KeycapProps) {
  const parts = keys.split(KEY_SEPARATOR).map((part) => part.trim());
  return (
    <span className='doc-keycaps'>
      {parts.map((part, index) => (
        <Fragment key={`${part}-${index}`}>
          {index > 0 && <span className='doc-keycaps__plus'>{KEY_SEPARATOR}</span>}
          <kbd className='doc-keycap'>{part}</kbd>
        </Fragment>
      ))}
    </span>
  );
}
