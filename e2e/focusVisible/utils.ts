import type { Page } from '@playwright/test';
import { MIN_OUTLINE_WIDTH_PX, NO_OUTLINE_STYLE, TRANSPARENT_ALPHA } from './constants';
import type { OutlineStyle } from './types';

/** The computed outline of the element that has focus. */
export function readFocusedOutline(page: Page): Promise<OutlineStyle> {
  return page.evaluate(() => {
    const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(
      document.activeElement ?? document.body,
    );
    return { style: outlineStyle, width: outlineWidth, color: outlineColor };
  });
}

/** The alpha channel of a computed `rgb()` or `rgba()` color; 1 when there is none. */
export function getAlpha(color: string): number {
  const channels = color.match(/[\d.]+/g)?.map(Number) ?? [];
  return channels.length > 3 ? channels[3] : 1;
}

/** Whether an outline can be seen: it has a style, a width and a color that is not clear. */
export function isOutlineVisible({ style, width, color }: OutlineStyle): boolean {
  return (
    style !== NO_OUTLINE_STYLE &&
    Number.parseFloat(width) > MIN_OUTLINE_WIDTH_PX &&
    getAlpha(color) > TRANSPARENT_ALPHA
  );
}
