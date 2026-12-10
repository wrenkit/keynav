import type { FakeResizeObserver, FakeResizeObserverHandle } from './types';

const GLOBAL_NAME = 'ResizeObserver';

class FakeObserver implements ResizeObserver, FakeResizeObserver {
  observed: Element[] = [];
  disconnectCount = 0;
  private connected = true;

  constructor(private readonly callback: ResizeObserverCallback) {}

  observe(target: Element) {
    this.connected = true;
    if (!this.observed.includes(target)) this.observed.push(target);
  }

  unobserve(target: Element) {
    this.observed = this.observed.filter((element) => element !== target);
  }

  disconnect() {
    this.observed = [];
    this.disconnectCount += 1;
    this.connected = false;
  }

  trigger() {
    if (!this.connected) return;
    const entries = this.observed.map((target) => ({ target }) as ResizeObserverEntry);
    this.callback(entries, this);
  }
}

/**
 * Replaces the global `ResizeObserver` with a fake that records every observer and lets a test
 * trigger it by hand. jsdom has no `ResizeObserver`, so without this the code under test sees a
 * browser that lacks one. Call `restore` in `afterEach`.
 */
export function installFakeResizeObserver(): FakeResizeObserverHandle {
  const previous = Object.getOwnPropertyDescriptor(globalThis, GLOBAL_NAME);
  const instances: FakeObserver[] = [];

  class RecordingObserver extends FakeObserver {
    constructor(callback: ResizeObserverCallback) {
      super(callback);
      instances.push(this);
    }
  }

  Object.defineProperty(globalThis, GLOBAL_NAME, {
    value: RecordingObserver,
    configurable: true,
    writable: true,
  });

  return {
    instances,
    restore() {
      if (previous) Object.defineProperty(globalThis, GLOBAL_NAME, previous);
      else delete (globalThis as Partial<typeof globalThis>).ResizeObserver;
    },
  };
}
