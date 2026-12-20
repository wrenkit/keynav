/**
 * The geometry of one element, in CSS pixels relative to the viewport.
 */
export interface FixtureBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Fixture geometry keyed by item id, so a test describes a layout once and the same
 * data can drive both the stubbed rects and the expected navigation result.
 */
export type FixtureBoxes = Record<string, FixtureBox>;

/**
 * Undoes a stub and puts the element back to its original `getBoundingClientRect`.
 */
export type RestoreBoundingRect = () => void;
