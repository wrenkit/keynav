/**
 * A watch on the browser globals that code must not touch on the server.
 */
export interface BrowserGlobalsWatch {
  /** The name of each global that was read, in order. A global read twice appears twice. */
  readonly touched: readonly string[];
  /** Removes the watch. Call it in `afterEach`. */
  stop(): void;
}
