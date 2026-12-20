import type { KeynavRegistry, KeynavUnregister } from './types';

/**
 * Creates an empty item registry.
 *
 * Registration is idempotent so React Strict Mode can register, unregister and register
 * again: an unregister function only removes its own element, so a stale unregister
 * from an earlier mount never removes a newer registration.
 */
export function createRegistry(): KeynavRegistry {
  const elementsById = new Map<string, HTMLElement>();

  return {
    register(id: string, element: HTMLElement): KeynavUnregister {
      elementsById.set(id, element);
      return () => {
        if (elementsById.get(id) === element) elementsById.delete(id);
      };
    },
    get(id: string) {
      return elementsById.get(id);
    },
    get size() {
      return elementsById.size;
    },
    clear() {
      elementsById.clear();
    },
  };
}
