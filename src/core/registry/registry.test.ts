import { describe, expect, it } from 'vitest';
import { createRegistry } from './registry';

describe('createRegistry', () => {
  it('keeps one entry when the same id and element register twice', () => {
    const registry = createRegistry();
    const element = document.createElement('button');
    registry.register('a', element);
    registry.register('a', element);
    expect(registry.size).toBe(1);
    expect(registry.get('a')).toBe(element);
  });

  it('restores the entry after register, unregister, register', () => {
    const registry = createRegistry();
    const element = document.createElement('button');
    registry.register('a', element)();
    expect(registry.get('a')).toBeUndefined();
    registry.register('a', element);
    expect(registry.size).toBe(1);
    expect(registry.get('a')).toBe(element);
  });

  it('ignores a stale unregister after the id got a new element', () => {
    const registry = createRegistry();
    const first = document.createElement('button');
    const second = document.createElement('button');
    const unregisterFirst = registry.register('a', first);
    registry.register('a', second);
    unregisterFirst();
    expect(registry.get('a')).toBe(second);
  });

  it('lets an unregister function run more than once', () => {
    const registry = createRegistry();
    const unregister = registry.register('a', document.createElement('button'));
    unregister();
    expect(() => unregister()).not.toThrow();
    expect(registry.size).toBe(0);
  });

  it('clears every registration', () => {
    const registry = createRegistry();
    registry.register('a', document.createElement('button'));
    registry.register('b', document.createElement('button'));
    registry.clear();
    expect(registry.size).toBe(0);
  });
});
