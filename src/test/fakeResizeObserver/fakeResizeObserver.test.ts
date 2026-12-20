import { afterEach, describe, expect, it, vi } from 'vitest';
import { installFakeResizeObserver } from '@test/fakeResizeObserver';
import type { FakeResizeObserverHandle } from '@test/fakeResizeObserver';

let handle: FakeResizeObserverHandle | undefined;

afterEach(() => {
  handle?.restore();
  handle = undefined;
});

describe('installFakeResizeObserver', () => {
  it('defines ResizeObserver while installed and removes it on restore', () => {
    expect(typeof ResizeObserver).toBe('undefined');
    handle = installFakeResizeObserver();
    expect(typeof ResizeObserver).toBe('function');
    handle.restore();
    handle = undefined;
    expect(typeof ResizeObserver).toBe('undefined');
  });

  it('records every observer that is created, with what it observes', () => {
    handle = installFakeResizeObserver();
    const first = new ResizeObserver(() => {});
    const second = new ResizeObserver(() => {});
    const element = document.createElement('div');
    first.observe(element);

    expect(handle.instances).toHaveLength(2);
    expect(handle.instances[0].observed).toEqual([element]);
    expect(handle.instances[1].observed).toEqual([]);
    second.disconnect();
  });

  it('stops observing on unobserve and counts disconnects', () => {
    handle = installFakeResizeObserver();
    const observer = new ResizeObserver(() => {});
    const element = document.createElement('div');
    observer.observe(element);
    observer.unobserve(element);
    expect(handle.instances[0].observed).toEqual([]);

    observer.observe(element);
    observer.disconnect();
    observer.disconnect();
    expect(handle.instances[0].observed).toEqual([]);
    expect(handle.instances[0].disconnectCount).toBe(2);
  });

  it('runs the callback with an entry per observed element when triggered', () => {
    handle = installFakeResizeObserver();
    const callback = vi.fn();
    const observer = new ResizeObserver(callback);
    const element = document.createElement('div');
    observer.observe(element);

    handle.instances[0].trigger();

    expect(callback).toHaveBeenCalledTimes(1);
    const [entries, passedObserver] = callback.mock.calls[0];
    expect(entries.map((entry: ResizeObserverEntry) => entry.target)).toEqual([
      element,
    ]);
    expect(passedObserver).toBe(observer);
  });

  it('does not call the callback after a disconnect', () => {
    handle = installFakeResizeObserver();
    const callback = vi.fn();
    const observer = new ResizeObserver(callback);
    observer.observe(document.createElement('div'));
    observer.disconnect();

    handle.instances[0].trigger();

    expect(callback).not.toHaveBeenCalled();
  });

  it('restores a ResizeObserver that existed before', () => {
    const original = class {};
    Object.defineProperty(globalThis, 'ResizeObserver', {
      value: original,
      configurable: true,
      writable: true,
    });
    handle = installFakeResizeObserver();
    expect(ResizeObserver).not.toBe(original);
    handle.restore();
    handle = undefined;
    expect(ResizeObserver).toBe(original);
    delete (globalThis as Partial<typeof globalThis>).ResizeObserver;
  });
});
