import { EMPTY_SIZE } from './constants';

/** Whether a box has a width or a height, which means the element has been laid out. */
export function hasArea({ width, height }: Pick<DOMRect, 'width' | 'height'>): boolean {
  return width > EMPTY_SIZE || height > EMPTY_SIZE;
}

/**
 * The environment's `ResizeObserver`, or `null` when it has none (the server, old browsers,
 * jsdom). Looked up when called, never at import, so merely loading the module touches nothing.
 */
export function getResizeObserverConstructor(): typeof ResizeObserver | null {
  return typeof ResizeObserver === 'undefined' ? null : ResizeObserver;
}
