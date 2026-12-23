import type { KeyFaceViewProps } from './types';

/**
 * One keycap: its glyph, its word, or both. It carries no ARIA of its own: the combination around
 * it is one image with the full key names, and aria-label is not allowed on a plain kbd.
 */
export function KeyFaceView({ face: { glyph, text } }: KeyFaceViewProps) {
  return (
    <kbd className='doc-keycap'>
      {glyph && (
        <span className='doc-keycap__glyph' aria-hidden='true'>
          {glyph}
        </span>
      )}
      {text && <span className='doc-keycap__text'>{text}</span>}
    </kbd>
  );
}
