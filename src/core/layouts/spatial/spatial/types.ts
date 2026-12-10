import type { MeasuredElement } from '@core/measure';
import type { LinearNavigationOptions } from '@core/layouts/linear';

/**
 * The collection state that {@link getSpatialTargetId} reads.
 */
export interface SpatialNavigationOptions extends Omit<
  LinearNavigationOptions,
  'layout'
> {
  /**
   * The element registered for an id, if any. Boxes are read from these elements, so the
   * controller passes measured elements that serve each box from its cache. An item with no
   * element cannot be picked.
   */
  getElement: (id: string) => MeasuredElement | undefined;
  /**
   * The band size in pixels, in place of half the current item's size; see
   * {@link pickNeighbor}. A value that is not a finite number of at least 0 is ignored.
   */
  rowTolerance?: number;
}
