/**
 * One `ResizeObserver` created while the fake is installed, with what a test needs to inspect
 * and drive it.
 */
export interface FakeResizeObserver {
  /** The elements it observes right now. */
  readonly observed: readonly Element[];
  /** How many times `disconnect` was called on it. */
  readonly disconnectCount: number;
  /**
   * Simulates the browser reporting a size change: calls the callback with one entry per
   * observed element. Does nothing after `disconnect`, like a real observer.
   */
  trigger(): void;
}

/**
 * Returned by {@link installFakeResizeObserver}.
 */
export interface FakeResizeObserverHandle {
  /** Every observer created since the fake was installed, in creation order. */
  readonly instances: readonly FakeResizeObserver[];
  /** Puts back whatever `ResizeObserver` was there before, or removes it. */
  restore(): void;
}
