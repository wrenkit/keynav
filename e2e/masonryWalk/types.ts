import type { KeyboardKey } from '@keys/KeyboardKey';

/** One key press in a walk and the index of the tile that must have focus after it. */
export interface WalkStep {
  key: KeyboardKey;
  /** An index into the story's tiles, in document order. */
  expected: number;
}
