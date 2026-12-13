/**
 * Removes one registration. Calling it more than once, or after the id was registered
 * again with another element, does nothing.
 */
export type KeynavUnregister = () => void;

/**
 * The item elements a controller knows about, keyed by item id.
 */
export interface KeynavRegistry {
  /**
   * Stores `element` under `id`, replacing any element stored under that id before.
   * Registering the same id and element again keeps a single entry.
   */
  register(id: string, element: HTMLElement): KeynavUnregister;
  /** The element registered under `id`, if any. */
  get(id: string): HTMLElement | undefined;
  /** How many ids currently have an element. */
  readonly size: number;
  /** Removes every registration. */
  clear(): void;
}
