import { KeynavLayout } from '@core/enums';
import { ID_SEPARATOR, READOUT_SEPARATOR, VANILLA_CLASS } from './constants';
import type { VanillaReadout } from './types';

/** Creates an element with a class and, optionally, text. */
export function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** The text of a readout: its label, then the value or the empty text. */
export function formatReadout(readout: VanillaReadout, value: string | null): string {
  return `${readout.label}${READOUT_SEPARATOR}${value ? value : readout.empty}`;
}

/** Joins ids for a readout, or `null` when there are none. */
export function joinIds(ids: readonly string[]): string | null {
  return ids.length > 0 ? ids.join(ID_SEPARATOR) : null;
}

/** A live readout element, announced politely when its text changes. */
export function createReadout(className: string): HTMLOutputElement {
  const output = createElement('output', className);
  output.setAttribute('aria-live', 'polite');
  return output;
}

/**
 * The classes of a list container: a vertical list stacks its items in one column, and a
 * horizontal list lays them out in a row that wraps, as the React demos do.
 */
export function getListClass(layout: KeynavLayout): string {
  return layout === KeynavLayout.Horizontal
    ? VANILLA_CLASS.horizontal
    : VANILLA_CLASS.vertical;
}
