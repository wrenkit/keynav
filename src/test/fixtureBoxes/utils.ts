import type { FixtureBox, FixtureBoxes, RestoreBoundingRect } from './types';

function createRect({ left, top, width, height }: FixtureBox): DOMRect {
  const rect = {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  };
  return { ...rect, toJSON: () => rect };
}

/**
 * Makes one element report the given box from `getBoundingClientRect`.
 * Other elements are not affected; they keep jsdom's all-zero rect.
 */
export function stubBoundingRect(
  element: Element,
  box: FixtureBox,
): RestoreBoundingRect {
  element.getBoundingClientRect = () => createRect(box);
  return () => {
    delete (element as Partial<Element>).getBoundingClientRect;
  };
}

/**
 * Stubs every element whose id has a box in the fixture.
 * Throws when the fixture names an id that has no element, so a typo fails the test.
 */
export function stubFixtureBoxes(
  boxes: FixtureBoxes,
  elementsById: Record<string, Element>,
): RestoreBoundingRect {
  const restoreAll = Object.entries(boxes).map(([id, box]) => {
    const element = elementsById[id];
    if (!element) throw new Error(`No element for fixture box "${id}"`);
    return stubBoundingRect(element, box);
  });
  return () => restoreAll.forEach((restore) => restore());
}
