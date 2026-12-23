import type { KeyStepKindOptions } from './enums';

/** What one keycap shows: a glyph, a word, or both, and the name screen readers announce. */
export interface KeyFace {
  /** The key symbol, such as "⇧" or "↓". Hidden from screen readers. */
  glyph?: string;
  /** The word on the keycap, such as "Shift". */
  text?: string;
  /** The name screen readers announce for this keycap. */
  label: string;
}

/** One key of a combination: a single keycap, a platform pair, or the four arrows. */
export interface KeyStep {
  kind: KeyStepKindOptions;
  faces: KeyFace[];
  /** Words after the keycaps that are not a key, such as "with wrap". */
  suffix?: string;
}

/** A combination split into its keys, in the order they are pressed. */
export interface KeyCombo {
  steps: KeyStep[];
}

/** Keys pressed together, written with "+", such as "Shift+Arrow". */
export interface KeycapProps {
  keys: string;
}

export interface KeyFaceViewProps {
  face: KeyFace;
}
