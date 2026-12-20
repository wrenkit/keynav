import type { Direction } from '@core/enums';

/**
 * The size and position of one item on screen, in CSS pixels. All boxes passed to one call must
 * use the same origin, for example the viewport, which is what `getBoundingClientRect` gives.
 */
export interface SpatialBox {
  /** Distance from the origin to the left edge. */
  left: number;
  /** Distance from the origin to the top edge. */
  top: number;
  /** Width of the item. */
  width: number;
  /** Height of the item. */
  height: number;
}

/**
 * An item that focus can move to.
 */
export interface SpatialCandidate {
  /** The item id that {@link pickNeighbor} returns when this item is picked. */
  id: string;
  /** Where the item is on screen. */
  box: SpatialBox;
}

/**
 * What {@link pickNeighbor} reads.
 */
export interface PickNeighborOptions {
  /** The box of the item focus is on. */
  current: SpatialBox;
  /**
   * The items focus can move to, in document order. Leave out the current item and every item
   * that must not receive focus, such as disabled ones: an item that is not listed is never
   * picked. Document order breaks exact ties, so list items in the order they appear.
   */
  candidates: readonly SpatialCandidate[];
  /** The arrow that was pressed. */
  direction: Direction;
  /**
   * The band size in pixels, in place of half the current item's size. A value that is not a
   * finite number of at least 0 is ignored.
   */
  rowTolerance?: number;
  /** Whether the collection reads right to left, which swaps Left and Right. */
  rtl?: boolean;
}

/**
 * A point, in the same pixels as {@link SpatialBox}.
 */
export interface BoxCenter {
  /** Horizontal position. */
  x: number;
  /** Vertical position. */
  y: number;
}

/**
 * How one direction reads the screen: along which axis it moves and towards which end.
 */
export interface DirectionVector {
  /** `true` when the main axis is horizontal (Left and Right), `false` when it is vertical. */
  horizontal: boolean;
  /** 1 when the direction runs towards larger coordinates (Right, Down), -1 towards smaller. */
  sign: 1 | -1;
}

/**
 * One candidate seen from the current item, in the direction of the arrow.
 */
export interface Neighbor {
  /** The candidate id. */
  id: string;
  /** Position of the candidate in the list, which is document order. */
  index: number;
  /** How far ahead its center is along the main axis. Positive for a candidate that is ahead. */
  main: number;
  /** How far its center is from the current item's center across the main axis. Never negative. */
  cross: number;
}
