import { ITEM_ID_ATTRIBUTE, ITEM_SELECTOR } from '../keyboardSession';

/** The tile elements under a container, keyed by the id they carry. */
export function collectTiles(container: HTMLElement): Record<string, HTMLElement> {
  return Object.fromEntries(
    Array.from(container.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).map((tile) => [
      tile.getAttribute(ITEM_ID_ATTRIBUTE) ?? '',
      tile,
    ]),
  );
}
