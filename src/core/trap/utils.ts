import {
  DISPLAY_NONE,
  EXCLUDED_SELECTORS,
  FOCUSABLE_SELECTORS,
  INERT_SELECTOR,
  INVISIBLE_VISIBILITY_VALUES,
  NATURAL_TAB_ORDER,
  SELECTOR_SEPARATOR,
  TABINDEX_ATTRIBUTE,
} from './constants';
import type { TrapStack } from './types';

/** The tabindex of an element: the attribute as a number, or `0` when it has none or a bad one. */
function getTabIndex(element: HTMLElement): number {
  const value = Number.parseInt(element.getAttribute(TABINDEX_ATTRIBUTE) ?? '', 10);
  return Number.isNaN(value) ? NATURAL_TAB_ORDER : value;
}

/**
 * Whether the element is not shown: it, or an ancestor up to the root, computes to
 * `display: none` (which is what the `hidden` attribute does, unless a style overrides it), or it
 * computes to `visibility: hidden` or `collapse`. `visibility` is inherited, so the element's own computed value is enough; `display` is not, so each ancestor
 * is read.
 */
function isHidden(element: HTMLElement): boolean {
  const view = element.ownerDocument.defaultView;
  if (!view) return false;
  if (INVISIBLE_VISIBILITY_VALUES.includes(view.getComputedStyle(element).visibility)) {
    return true;
  }
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (view.getComputedStyle(node).display === DISPLAY_NONE) return true;
  }
  return false;
}

/** Whether the element is not disabled, not hidden and not inert. */
function isTabbable(element: HTMLElement): boolean {
  return (
    !EXCLUDED_SELECTORS.some((selector) => element.matches(selector)) &&
    !element.closest(INERT_SELECTOR) &&
    !isHidden(element)
  );
}

/**
 * The elements inside the container that the Tab key reaches, in tab order: elements with a
 * positive tabindex first, in ascending order, then the others in document order. The container
 * itself is never included. Elements that are disabled, hidden (`hidden`, `display: none`,
 * `visibility: hidden`), inert, or have a negative tabindex are left out (a negative tabindex
 * matches neither list below).
 */
export function getTabbables(container: HTMLElement): HTMLElement[] {
  const tabbables = Array.from(
    container.querySelectorAll<HTMLElement>(
      FOCUSABLE_SELECTORS.join(SELECTOR_SEPARATOR),
    ),
  ).filter(isTabbable);
  const positive = tabbables
    .filter((element) => getTabIndex(element) > NATURAL_TAB_ORDER)
    .sort((a, b) => getTabIndex(a) - getTabIndex(b));
  const natural = tabbables.filter(
    (element) => getTabIndex(element) === NATURAL_TAB_ORDER,
  );
  return [...positive, ...natural];
}

/** Creates an empty stack of active traps. */
export function createTrapStack<T>(): TrapStack<T> {
  const entries: T[] = [];
  return {
    push(entry) {
      if (!entries.includes(entry)) entries.push(entry);
    },
    remove(entry) {
      const index = entries.indexOf(entry);
      if (index !== -1) entries.splice(index, 1);
    },
    isTop(entry) {
      return entries.at(-1) === entry;
    },
  };
}
