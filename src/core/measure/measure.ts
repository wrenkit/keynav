import { getResizeObserverConstructor, hasArea } from './utils';
import type { Measure, MeasuredElement, MeasureOptions } from './types';

/**
 * Creates the box cache and container observer for one controller. See {@link Measure} for when
 * boxes are measured and when the cache is dropped.
 *
 * Creating it reads nothing from the environment, so it is safe on the server.
 */
export function createMeasure(options: MeasureOptions): Measure {
  const boxes = new Map<Element, DOMRect>();
  let container: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;
  let observedContainer: HTMLElement | null = null;
  let destroyed = false;

  const invalidate = () => {
    boxes.clear();
  };

  const readBox = (element: Element): DOMRect => {
    const cached = boxes.get(element);
    if (cached) return cached;
    const box = element.getBoundingClientRect();
    boxes.set(element, box);
    return box;
  };

  const toMeasured = (element: HTMLElement): MeasuredElement => ({
    getBoundingClientRect: () => readBox(element),
  });

  const disconnect = () => {
    observer?.disconnect();
    observer = null;
    observedContainer = null;
    invalidate();
  };

  const sync = () => {
    if (destroyed || container === null || !options.needsGeometry()) {
      disconnect();
      return;
    }
    if (observer !== null && observedContainer === container) return;
    disconnect();
    const Observer = getResizeObserverConstructor();
    if (Observer === null) return;
    observer = new Observer(invalidate);
    observer.observe(container);
    observedContainer = container;
  };

  return {
    getElement(id) {
      const element = destroyed ? undefined : options.getElement(id);
      return element ? toMeasured(element) : undefined;
    },
    getContainer() {
      return container ? toMeasured(container) : null;
    },
    setContainer(element) {
      if (destroyed) return;
      container = element;
      invalidate();
      sync();
    },
    sync,
    startFrame() {
      if (observer === null) invalidate();
    },
    invalidate,
    hasGeometry() {
      if (destroyed) return false;
      return options.getIds().some((id) => {
        const element = options.getElement(id);
        return element !== undefined && hasArea(readBox(element));
      });
    },
    get isObserving() {
      return observer !== null;
    },
    destroy() {
      destroyed = true;
      container = null;
      disconnect();
    },
  };
}
