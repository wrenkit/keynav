import { Direction } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';

/** The arrow key that asks for each direction. */
export const ARROW_DIRECTIONS: ReadonlyMap<string, Direction> = new Map([
  [KeyboardKey.ArrowUp, Direction.Up],
  [KeyboardKey.ArrowDown, Direction.Down],
  [KeyboardKey.ArrowLeft, Direction.Left],
  [KeyboardKey.ArrowRight, Direction.Right],
]);

/** The direction a wrap looks back along: the opposite of the arrow that was pressed. */
export const OPPOSITE_DIRECTIONS: Record<Direction, Direction> = {
  [Direction.Up]: Direction.Down,
  [Direction.Down]: Direction.Up,
  [Direction.Left]: Direction.Right,
  [Direction.Right]: Direction.Left,
};

/** The keys that jump to the first and the last enabled item, as in the linear layouts. */
export const EDGE_KEYS: readonly string[] = [KeyboardKey.Home, KeyboardKey.End];

/** A wrap candidate must lie behind the current item by more than this. */
export const NO_DISTANCE = 0;
