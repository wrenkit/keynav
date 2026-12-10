/**
 * Something that reports its box, like an element. The grid layout reads boxes through this, so
 * it can be given a measured element whose box comes from the cache.
 */
export type MeasuredElement = Pick<HTMLElement, 'getBoundingClientRect'>;

/**
 * What {@link createMeasure} needs to know about the collection. Everything is read lazily, when a
 * box is asked for, so nothing here runs while the controller is created.
 */
export interface MeasureOptions {
  /** The element registered for an id, if any. */
  getElement: (id: string) => HTMLElement | undefined;
  /** Every item id, in document order. */
  getIds: () => readonly string[];
  /**
   * Whether the current layout reads geometry the container size can change: a grid whose
   * columns are inferred, or the spatial layout. The observer only runs while this is `true`.
   */
  needsGeometry: () => boolean;
}

/**
 * Measures item and container boxes on demand and caches them.
 *
 * **When it measures.** Never while the controller is created, never during render, and never on
 * the server. A box is read with `getBoundingClientRect` the first time a layout asks for it, then
 * served from the cache until the cache is dropped. A key press reads each box at most once, however
 * many candidates the layout looks at.
 *
 * **When the cache is dropped.** On {@link Measure.invalidate}, which the controller calls when an
 * item registers or unregisters and when the ids change, and when the observed container resizes.
 * Without an observer the cache only lives for one frame of input: {@link Measure.startFrame}
 * drops it, so every key press measures again.
 *
 * **The observer.** A `ResizeObserver` watches the container, created only in a browser, only
 * once a container is set and only while {@link MeasureOptions.needsGeometry} is `true`. When
 * `ResizeObserver` does not exist (old browsers, jsdom) there is no observer and the per key press
 * measuring above is what keeps boxes fresh.
 */
export interface Measure {
  /**
   * The registered element for `id`, or `undefined` when none is registered. Its
   * `getBoundingClientRect` returns the cached box, measuring the element on the first call.
   */
  getElement(id: string): MeasuredElement | undefined;
  /** The container, or `null` when none is set. Its box is cached like an item's. */
  getContainer(): MeasuredElement | null;
  /**
   * Sets the container to watch, or clears it with `null`, and drops the cache. Starts, moves or
   * stops the observer as {@link Measure.sync} would.
   */
  setContainer(element: HTMLElement | null): void;
  /**
   * Starts or stops the observer to match {@link MeasureOptions.needsGeometry}. Call it when the
   * options change. It does nothing when the observer already matches.
   */
  sync(): void;
  /**
   * Marks the start of a key press (or another read of the layout). Drops the cache unless an
   * observer is watching, because only an observer tells the cache when it went stale.
   */
  startFrame(): void;
  /** Drops the cache so the next box is measured again. */
  invalidate(): void;
  /**
   * Whether the registered elements have a layout: `true` once at least one has a box with a
   * width or a height. It is `false` on the server, before any element is registered, and on
   * first paint while the elements have not been laid out yet (a zero box).
   *
   * The spatial layout uses it as its first-paint fallback: while it is `false` there is nothing
   * to compare, so the layout behaves as a vertical list, or as a grid when `columns` is set,
   * instead of guessing neighbors from empty boxes. It measures (and caches) elements until it
   * finds one with a box, so call it from a key press, never from render.
   */
  hasGeometry(): boolean;
  /** Whether a `ResizeObserver` is watching the container right now. */
  readonly isObserving: boolean;
  /** Disconnects the observer and drops the cache and the container. Later calls do nothing. */
  destroy(): void;
}
