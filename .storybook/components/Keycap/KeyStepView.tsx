import { Fragment } from 'react';
import { KeyFaceView } from './KeyFaceView';
import { ARROW_SEPARATOR, PLATFORM_SEPARATOR } from './constants';
import { KeyStepKindOptions } from './enums';
import type { KeyStep } from './types';

/** The keycaps of one step: one key, the macOS and the Windows and Linux key, or the four arrows. */
export function KeyStepView({ kind, faces, suffix }: KeyStep) {
  const separator =
    kind === KeyStepKindOptions.Platform ? PLATFORM_SEPARATOR : ARROW_SEPARATOR;
  return (
    <>
      {faces.map((face, index) => (
        <Fragment key={face.label}>
          {index > 0 && (
            <span className='doc-keycaps__joiner' aria-hidden='true'>
              {separator}
            </span>
          )}
          <KeyFaceView face={face} />
        </Fragment>
      ))}
      {suffix && <span className='doc-keycaps__suffix'>{suffix}</span>}
    </>
  );
}
