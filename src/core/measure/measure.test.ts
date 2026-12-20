import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubBoundingRect, stubFixtureBoxes } from '@test/fixtureBoxes';
import type { FixtureBox, FixtureBoxes } from '@test/fixtureBoxes';
import { installFakeResizeObserver } from '@test/fakeResizeObserver';
import type { FakeResizeObserverHandle } from '@test/fakeResizeObserver';
import { createMeasure } from './measure';
import type { Measure } from './types';

const IDS = ['a', 'b', 'c'];
const BOXES: FixtureBoxes = {
  a: { left: 0, top: 0, width: 100, height: 50 },
  b: { left: 110, top: 0, width: 100, height: 50 },
  c: { left: 0, top: 60, width: 100, height: 50 },
};
const CONTAINER_BOX: FixtureBox = { left: 0, top: 0, width: 300, height: 200 };
const EMPTY_BOX: FixtureBox = { left: 0, top: 0, width: 0, height: 0 };

interface Setup {
  measure: Measure;
  elements: Record<string, HTMLElement>;
  reads: Record<string, ReturnType<typeof vi.fn>>;
  container: HTMLElement;
  containerReads: ReturnType<typeof vi.fn>;
  needsGeometry: ReturnType<typeof vi.fn<() => boolean>>;
  register: (id: string, element: HTMLElement) => void;
}

/** Counts every `getBoundingClientRect` call on an element that already has a stub. */
function countReads(element: HTMLElement) {
  const spy = vi.fn(element.getBoundingClientRect.bind(element));
  element.getBoundingClientRect = spy;
  return spy;
}

function setup(boxes: FixtureBoxes = BOXES, needs = true): Setup {
  const registered = new Map<string, HTMLElement>();
  const elements = Object.fromEntries(
    IDS.map((id) => [id, document.createElement('button')]),
  );
  stubFixtureBoxes(boxes, elements);
  const reads = Object.fromEntries(IDS.map((id) => [id, countReads(elements[id])]));
  const container = document.createElement('div');
  stubBoundingRect(container, CONTAINER_BOX);
  const containerReads = countReads(container);
  const needsGeometry = vi.fn(() => needs);
  const measure = createMeasure({
    getElement: (id) => registered.get(id),
    getIds: () => IDS,
    needsGeometry,
  });
  return {
    measure,
    elements,
    reads,
    container,
    containerReads,
    needsGeometry,
    register: (id, element) => registered.set(id, element),
  };
}

let observers: FakeResizeObserverHandle | undefined;

beforeEach(() => {
  observers = undefined;
});

afterEach(() => {
  observers?.restore();
});

function installObserver() {
  observers = installFakeResizeObserver();
  return observers;
}

describe('getElement', () => {
  it('returns undefined for an id with no registered element', () => {
    const { measure } = setup();
    expect(measure.getElement('a')).toBeUndefined();
  });

  it('reports the registered element box', () => {
    const { measure, elements, register } = setup();
    register('b', elements.b);
    expect(measure.getElement('b')?.getBoundingClientRect()).toMatchObject({
      left: 110,
      top: 0,
      width: 100,
      height: 50,
    });
  });

  it('reads an element once however often it is asked in one frame', () => {
    const { measure, elements, reads, register } = setup();
    register('a', elements.a);
    measure.startFrame();
    for (let call = 0; call < 5; call += 1) {
      measure.getElement('a')?.getBoundingClientRect();
    }
    expect(reads.a).toHaveBeenCalledTimes(1);
  });

  it('reads nothing until a box is asked for', () => {
    const { measure, elements, reads, register } = setup();
    register('a', elements.a);
    measure.getElement('a');
    measure.startFrame();
    expect(reads.a).not.toHaveBeenCalled();
  });

  it('keeps one cached box per element', () => {
    const { measure, elements, reads, register } = setup();
    IDS.forEach((id) => register(id, elements[id]));
    measure.getElement('a')?.getBoundingClientRect();
    measure.getElement('b')?.getBoundingClientRect();
    measure.getElement('a')?.getBoundingClientRect();
    expect(reads.a).toHaveBeenCalledTimes(1);
    expect(reads.b).toHaveBeenCalledTimes(1);
    expect(reads.c).not.toHaveBeenCalled();
  });
});

describe('getContainer', () => {
  it('is null until a container is set', () => {
    const { measure } = setup();
    expect(measure.getContainer()).toBeNull();
  });

  it('reports the container box and reads it once per frame', () => {
    const { measure, container, containerReads } = setup();
    measure.setContainer(container);
    expect(measure.getContainer()?.getBoundingClientRect().height).toBe(200);
    measure.getContainer()?.getBoundingClientRect();
    expect(containerReads).toHaveBeenCalledTimes(1);
  });

  it('is null again after the container is cleared', () => {
    const { measure, container } = setup();
    measure.setContainer(container);
    measure.setContainer(null);
    expect(measure.getContainer()).toBeNull();
  });
});

describe('cache lifetime without a ResizeObserver', () => {
  it('measures again in every frame', () => {
    const { measure, elements, reads, register } = setup();
    register('a', elements.a);
    measure.startFrame();
    measure.getElement('a')?.getBoundingClientRect();
    measure.startFrame();
    measure.getElement('a')?.getBoundingClientRect();
    expect(reads.a).toHaveBeenCalledTimes(2);
  });

  it('sees a layout change in the next frame', () => {
    const { measure, elements, register } = setup();
    register('a', elements.a);
    measure.startFrame();
    expect(measure.getElement('a')?.getBoundingClientRect().top).toBe(0);
    stubBoundingRect(elements.a, { ...BOXES.a, top: 40 });
    measure.startFrame();
    expect(measure.getElement('a')?.getBoundingClientRect().top).toBe(40);
  });

  it('is not observing and does not throw when the container is set', () => {
    const { measure, container } = setup();
    expect(typeof ResizeObserver).toBe('undefined');
    expect(() => measure.setContainer(container)).not.toThrow();
    expect(measure.isObserving).toBe(false);
  });
});

describe('cache lifetime with a ResizeObserver', () => {
  it('keeps the cache across frames while the observer watches', () => {
    const fake = installObserver();
    const { measure, elements, reads, register, container } = setup();
    register('a', elements.a);
    measure.setContainer(container);
    expect(fake.instances).toHaveLength(1);
    measure.startFrame();
    measure.getElement('a')?.getBoundingClientRect();
    measure.startFrame();
    measure.getElement('a')?.getBoundingClientRect();
    expect(reads.a).toHaveBeenCalledTimes(1);
  });

  it('measures again after the container resizes', () => {
    const fake = installObserver();
    const { measure, elements, reads, register, container } = setup();
    register('a', elements.a);
    measure.setContainer(container);
    measure.getElement('a')?.getBoundingClientRect();

    stubBoundingRect(elements.a, { ...BOXES.a, top: 25 });
    fake.instances[0].trigger();

    expect(measure.getElement('a')?.getBoundingClientRect().top).toBe(25);
    expect(reads.a).toHaveBeenCalledTimes(1);
  });

  it('measures again after invalidate', () => {
    installObserver();
    const { measure, elements, reads, register, container } = setup();
    register('a', elements.a);
    measure.setContainer(container);
    measure.getElement('a')?.getBoundingClientRect();
    measure.invalidate();
    measure.getElement('a')?.getBoundingClientRect();
    expect(reads.a).toHaveBeenCalledTimes(2);
  });

  it('measures the container again after a resize', () => {
    const fake = installObserver();
    const { measure, container, containerReads } = setup();
    measure.setContainer(container);
    measure.getContainer()?.getBoundingClientRect();
    fake.instances[0].trigger();
    measure.getContainer()?.getBoundingClientRect();
    expect(containerReads).toHaveBeenCalledTimes(2);
  });
});

describe('when the observer exists', () => {
  it('does not create one before a container is set', () => {
    const fake = installObserver();
    const { measure } = setup();
    measure.sync();
    expect(fake.instances).toHaveLength(0);
  });

  it('does not create one when the layout needs no geometry', () => {
    const fake = installObserver();
    const { measure, container } = setup(BOXES, false);
    measure.setContainer(container);
    expect(fake.instances).toHaveLength(0);
    expect(measure.isObserving).toBe(false);
  });

  it('observes the container when the layout needs geometry', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.setContainer(container);
    expect(fake.instances).toHaveLength(1);
    expect(fake.instances[0].observed).toEqual([container]);
    expect(measure.isObserving).toBe(true);
  });

  it('starts observing when sync finds the layout now needs geometry', () => {
    const fake = installObserver();
    const { measure, container, needsGeometry } = setup(BOXES, false);
    measure.setContainer(container);
    needsGeometry.mockReturnValue(true);
    measure.sync();
    expect(fake.instances[0].observed).toEqual([container]);
  });

  it('stops observing when sync finds the layout no longer needs geometry', () => {
    const fake = installObserver();
    const { measure, container, needsGeometry } = setup();
    measure.setContainer(container);
    needsGeometry.mockReturnValue(false);
    measure.sync();
    expect(fake.instances[0].disconnectCount).toBe(1);
    expect(measure.isObserving).toBe(false);
  });

  it('keeps the same observer when sync runs again with nothing changed', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.setContainer(container);
    measure.sync();
    measure.sync();
    expect(fake.instances).toHaveLength(1);
    expect(fake.instances[0].disconnectCount).toBe(0);
  });

  it('moves to a new container and lets go of the old one', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    const next = document.createElement('div');
    measure.setContainer(container);
    measure.setContainer(next);
    expect(fake.instances[0].disconnectCount).toBe(1);
    expect(fake.instances[1].observed).toEqual([next]);
  });

  it('disconnects when the container is cleared', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.setContainer(container);
    measure.setContainer(null);
    expect(fake.instances[0].disconnectCount).toBe(1);
    expect(measure.isObserving).toBe(false);
  });

  it('stops observing and measuring fresh when the observer goes away', () => {
    const fake = installObserver();
    const { measure, elements, reads, register, container, needsGeometry } = setup();
    register('a', elements.a);
    measure.setContainer(container);
    measure.getElement('a')?.getBoundingClientRect();
    needsGeometry.mockReturnValue(false);
    measure.sync();
    measure.startFrame();
    measure.getElement('a')?.getBoundingClientRect();
    expect(reads.a).toHaveBeenCalledTimes(2);
    expect(fake.instances[0].observed).toEqual([]);
  });
});

describe('hasGeometry', () => {
  it('is false when no element is registered', () => {
    const { measure } = setup();
    expect(measure.hasGeometry()).toBe(false);
  });

  it('is false while every registered box is empty, as before first paint', () => {
    const { measure, elements, register } = setup({
      a: EMPTY_BOX,
      b: EMPTY_BOX,
      c: EMPTY_BOX,
    });
    IDS.forEach((id) => register(id, elements[id]));
    expect(measure.hasGeometry()).toBe(false);
  });

  it('is true when one registered box has an area', () => {
    const { measure, elements, register } = setup({
      a: EMPTY_BOX,
      b: BOXES.b,
      c: EMPTY_BOX,
    });
    IDS.forEach((id) => register(id, elements[id]));
    expect(measure.hasGeometry()).toBe(true);
  });

  it('is true for a box with a width and no height, and the reverse', () => {
    const { measure, elements, register } = setup({
      a: { ...EMPTY_BOX, width: 10 },
      b: EMPTY_BOX,
      c: EMPTY_BOX,
    });
    register('a', elements.a);
    expect(measure.hasGeometry()).toBe(true);
    stubBoundingRect(elements.a, { ...EMPTY_BOX, height: 10 });
    measure.invalidate();
    expect(measure.hasGeometry()).toBe(true);
  });

  it('stops at the first box that has an area', () => {
    const { measure, elements, reads, register } = setup();
    IDS.forEach((id) => register(id, elements[id]));
    expect(measure.hasGeometry()).toBe(true);
    expect(reads.a).toHaveBeenCalledTimes(1);
    expect(reads.b).not.toHaveBeenCalled();
    expect(reads.c).not.toHaveBeenCalled();
  });

  it('uses the cache instead of measuring again', () => {
    installObserver();
    const { measure, elements, reads, register, container } = setup();
    register('a', elements.a);
    measure.setContainer(container);
    measure.getElement('a')?.getBoundingClientRect();
    measure.hasGeometry();
    expect(reads.a).toHaveBeenCalledTimes(1);
  });

  it('becomes true once the layout appears and the cache is invalidated', () => {
    const { measure, elements, register } = setup({
      a: EMPTY_BOX,
      b: EMPTY_BOX,
      c: EMPTY_BOX,
    });
    register('a', elements.a);
    measure.startFrame();
    expect(measure.hasGeometry()).toBe(false);
    stubBoundingRect(elements.a, BOXES.a);
    measure.startFrame();
    expect(measure.hasGeometry()).toBe(true);
  });
});

describe('destroy', () => {
  it('disconnects the observer', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.setContainer(container);
    measure.destroy();
    expect(fake.instances[0].disconnectCount).toBe(1);
    expect(fake.instances[0].observed).toEqual([]);
    expect(measure.isObserving).toBe(false);
  });

  it('does not create an observer afterwards', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.destroy();
    measure.setContainer(container);
    measure.sync();
    expect(fake.instances).toHaveLength(0);
    expect(measure.getContainer()).toBeNull();
  });

  it('lets every method run afterwards without throwing', () => {
    installObserver();
    const { measure, container, elements, register } = setup();
    register('a', elements.a);
    measure.destroy();
    expect(() => {
      measure.invalidate();
      measure.startFrame();
      measure.sync();
      measure.setContainer(container);
      measure.getElement('a');
      measure.getContainer();
      measure.hasGeometry();
      measure.destroy();
    }).not.toThrow();
  });

  it('ignores a resize that arrives after the controller is destroyed', () => {
    const fake = installObserver();
    const { measure, container } = setup();
    measure.setContainer(container);
    measure.destroy();
    expect(() => fake.instances[0].trigger()).not.toThrow();
  });
});
