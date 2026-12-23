import { expect, test } from '@playwright/test';
import type { Frame, Page } from '@playwright/test';
import { readDocsIds, readStoryIds } from '../storybook';
import { MOBILE_VIEWPORTS, TOO_WIDE_HTML } from './constants';
import {
  describeOverflow,
  measureOverflow,
  openDocsFrame,
  openDocsInManager,
  openStoryFrame,
  openStoryInManager,
} from './utils';

/** Fails when the document of the frame is wider than its viewport. */
async function expectNoHorizontalOverflow(frame: Frame, label: string): Promise<void> {
  const report = await measureOverflow(frame);
  expect
    .soft(report.scrollWidth, `${label}: ${describeOverflow(report)}`)
    .toBeLessThanOrEqual(report.clientWidth);
}

/** Checks one page on its own and inside the manager, whose shell is checked too. */
async function checkPage(
  page: Page,
  label: string,
  openFrame: (page: Page) => Promise<Frame>,
  openManager: (page: Page) => Promise<Frame>,
): Promise<void> {
  await expectNoHorizontalOverflow(await openFrame(page), `${label} on its own`);
  const preview = await openManager(page);
  await expectNoHorizontalOverflow(page.mainFrame(), `${label} manager shell`);
  await expectNoHorizontalOverflow(preview, `${label} in the manager`);
}

for (const { name, width, height } of MOBILE_VIEWPORTS) {
  test.describe(`mobile layout at ${name}`, () => {
    test.use({ viewport: { width, height } });

    test('no docs page scrolls sideways', async ({ page, request }) => {
      for (const id of await readDocsIds(request)) {
        await test.step(id, () =>
          checkPage(
            page,
            id,
            (target) => openDocsFrame(target, id),
            (target) => openDocsInManager(target, id),
          ),
        );
      }
    });

    test('no story scrolls sideways', async ({ page, request }) => {
      for (const id of await readStoryIds(request)) {
        await test.step(id, () =>
          checkPage(
            page,
            id,
            (target) => openStoryFrame(target, id),
            (target) => openStoryInManager(target, id),
          ),
        );
      }
    });

    test('the check can fail: it finds a block wider than the viewport', async ({
      page,
      request,
    }) => {
      const [firstDocsId] = await readDocsIds(request);
      const frame = await openDocsFrame(page, firstDocsId);
      await frame.evaluate(
        (html) => document.body.insertAdjacentHTML('beforeend', html),
        TOO_WIDE_HTML,
      );
      const report = await measureOverflow(frame);
      expect(report.scrollWidth).toBeGreaterThan(report.clientWidth);
      expect(report.elements.length).toBeGreaterThan(0);
    });
  });
}
