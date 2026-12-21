import { Fragment } from 'react';
import { KeyStepView } from './KeyStepView';
import { KEY_SEPARATOR } from './constants';
import type { KeycapProps } from './types';
import { parseKeyCombo, speakKeyCombo } from './utils';

/**
 * Draws a key or a key combination as keycaps with the symbols of the keys, so "Shift+Tab" reads
 * as ⇧ Shift + ⇥ Tab, arrows as ↑ ↓ ← →, and a modifier that differs by platform shows both,
 * ⌘ Cmd / Ctrl. The whole combination has one accessible name, so a screen reader announces the
 * full key names once.
 */
export function Keycap({ keys }: KeycapProps) {
  const combo = parseKeyCombo(keys);
  return (
    <span
      className='doc-keycaps'
      role='img'
      aria-label={speakKeyCombo(combo)}
      data-keys={keys}
    >
      {combo.steps.map((step, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <span className='doc-keycaps__plus' aria-hidden='true'>
              {KEY_SEPARATOR}
            </span>
          )}
          <KeyStepView {...step} />
        </Fragment>
      ))}
    </span>
  );
}
