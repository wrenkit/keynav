import { expect, test } from '@playwright/test';
import {
  FAVICON_COLORS,
  FAVICON_PNG_PATH,
  FAVICON_SVG_PATH,
  ICON_LINKS,
  INTERNAL_PATH_PATTERN,
  MANAGER_PATH_PREFIX,
  PNG_CONTENT_TYPE,
  PNG_HEIGHT_OFFSET,
  PNG_SIGNATURE,
  PNG_SIZE,
  PNG_WIDTH_OFFSET,
  START_STORY_ID,
  STORYBOOK_DEFAULT_FAVICON_COLOR,
  SVG_CONTENT_TYPE,
} from './constants';

test.describe('Storybook favicon', () => {
  test('serves the keynav SVG favicon instead of the Storybook default', async ({
    request,
  }) => {
    const response = await request.get(FAVICON_SVG_PATH);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(SVG_CONTENT_TYPE);
    const svg = await response.text();
    expect(svg).toContain('viewBox="0 0 32 32"');
    for (const color of FAVICON_COLORS) expect(svg).toContain(color);
    expect(svg.toUpperCase()).not.toContain(
      STORYBOOK_DEFAULT_FAVICON_COLOR.toUpperCase(),
    );
    expect(svg.match(INTERNAL_PATH_PATTERN)).toBeNull();
  });

  test('serves the 32 by 32 PNG fallback', async ({ request }) => {
    const response = await request.get(FAVICON_PNG_PATH);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain(PNG_CONTENT_TYPE);
    const png = await response.body();
    expect([...png.subarray(0, PNG_SIGNATURE.length)]).toEqual(PNG_SIGNATURE);
    expect(png.readUInt32BE(PNG_WIDTH_OFFSET)).toBe(PNG_SIZE);
    expect(png.readUInt32BE(PNG_HEIGHT_OFFSET)).toBe(PNG_SIZE);
  });

  test('declares both favicons in the manager page and loads them', async ({
    page,
  }) => {
    await page.goto(`${MANAGER_PATH_PREFIX}${START_STORY_ID}`);
    const links = await page.locator('link[rel~="icon"]').evaluateAll((elements) =>
      elements.map((element) => ({
        type: element.getAttribute('type'),
        sizes: element.getAttribute('sizes'),
        href: element.getAttribute('href'),
      })),
    );
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(ICON_LINKS).toContainEqual(link);
    for (const { href } of ICON_LINKS)
      expect(links.map((link) => link.href)).toContain(href);

    const loaded = await page.evaluate(
      async (sources: string[]) => {
        return Promise.all(
          sources.map(
            (source) =>
              new Promise<boolean>((resolve) => {
                const image = new Image();
                image.onload = () => resolve(image.naturalWidth > 0);
                image.onerror = () => resolve(false);
                image.src = source;
              }),
          ),
        );
      },
      ICON_LINKS.map(({ href }) => href),
    );
    expect(loaded).toEqual(ICON_LINKS.map(() => true));
  });
});
