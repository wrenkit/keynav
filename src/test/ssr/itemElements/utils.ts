import { ITEM_ID_ATTRIBUTE, ITEM_SELECTOR } from '@test/integration/keyboardSession';

/** The item elements inside a collection, by item id. */
export function readItemElements(list: HTMLElement): Record<string, HTMLElement> {
  return Object.fromEntries(
    [...list.querySelectorAll<HTMLElement>(ITEM_SELECTOR)].map((element) => [
      element.getAttribute(ITEM_ID_ATTRIBUTE) ?? '',
      element,
    ]),
  );
}
