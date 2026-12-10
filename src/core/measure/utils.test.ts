import { afterEach, describe, expect, it } from 'vitest';
import { installFakeResizeObserver } from '@test/fakeResizeObserver';
import type { FakeResizeObserverHandle } from '@test/fakeResizeObserver';
import { getResizeObserverConstructor, hasArea } from './utils';

describe('hasArea', () => {
  it.each([
    [{ width: 10, height: 10 }, true],
    [{ width: 10, height: 0 }, true],
    [{ width: 0, height: 10 }, true],
    [{ width: 0, height: 0 }, false],
  ])('is decided by width and height: %j -> %s', (size, expected) => {
    expect(hasArea(size)).toBe(expected);
  });

  it('is false for a size that is not a number', () => {
    expect(hasArea({ width: Number.NaN, height: Number.NaN })).toBe(false);
  });
});

describe('getResizeObserverConstructor', () => {
  let handle: FakeResizeObserverHandle | undefined;

  afterEach(() => {
    handle?.restore();
    handle = undefined;
  });

  it('returns null when the environment has no ResizeObserver', () => {
    expect(getResizeObserverConstructor()).toBeNull();
  });

  it('returns the constructor when the environment has one', () => {
    handle = installFakeResizeObserver();
    expect(getResizeObserverConstructor()).toBe(ResizeObserver);
  });
});
