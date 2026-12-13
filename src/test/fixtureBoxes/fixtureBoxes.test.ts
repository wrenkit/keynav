import { describe, expect, it } from 'vitest';
import { stubBoundingRect, stubFixtureBoxes } from '@test/fixtureBoxes';
import type { FixtureBoxes } from '@test/fixtureBoxes';

const BOX = { left: 10, top: 20, width: 100, height: 40 };

describe('stubBoundingRect', () => {
  it('returns exactly the fixture rect for the stubbed element', () => {
    const element = document.createElement('div');
    stubBoundingRect(element, BOX);

    expect(element.getBoundingClientRect()).toMatchObject({
      x: 10,
      y: 20,
      left: 10,
      top: 20,
      width: 100,
      height: 40,
      right: 110,
      bottom: 60,
    });
  });

  it('returns a zero rect for elements that are not stubbed', () => {
    const stubbed = document.createElement('div');
    const other = document.createElement('div');
    stubBoundingRect(stubbed, BOX);

    expect(other.getBoundingClientRect()).toMatchObject({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      right: 0,
      bottom: 0,
    });
  });

  it('restores the zero rect', () => {
    const element = document.createElement('div');
    const restore = stubBoundingRect(element, BOX);
    restore();

    expect(element.getBoundingClientRect().width).toBe(0);
  });
});

describe('stubFixtureBoxes', () => {
  const boxes: FixtureBoxes = {
    a: { left: 0, top: 0, width: 50, height: 50 },
    b: { left: 60, top: 0, width: 50, height: 80 },
  };

  it('gives every element in the fixture its own rect', () => {
    const elements = {
      a: document.createElement('li'),
      b: document.createElement('li'),
    };
    stubFixtureBoxes(boxes, elements);

    expect(elements.a.getBoundingClientRect()).toMatchObject({ left: 0, height: 50 });
    expect(elements.b.getBoundingClientRect()).toMatchObject({ left: 60, height: 80 });
  });

  it('restores every element', () => {
    const elements = {
      a: document.createElement('li'),
      b: document.createElement('li'),
    };
    const restore = stubFixtureBoxes(boxes, elements);
    restore();

    expect(elements.a.getBoundingClientRect().width).toBe(0);
    expect(elements.b.getBoundingClientRect().width).toBe(0);
  });

  it('throws when the fixture names an id with no element', () => {
    expect(() => stubFixtureBoxes(boxes, { a: document.createElement('li') })).toThrow(
      'No element for fixture box "b"',
    );
  });
});
