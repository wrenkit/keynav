import { expect, test } from '@playwright/test';
import { formatViolations, isBlocking, splitViolations } from '@test/axeReport';
import { readIndexIds, readDocsIds } from '../storybook';
import { BAD_IMAGE_HTML, BROKEN_LINK_HTML, DOCS_PAGES, DOCS_ROOT } from './constants';
import { checkLinks, openDocsPage, readPageLinks, runAxeOnDocs } from './utils';

test.describe('documentation pages', () => {
  test('every page of the guide is in the build', async ({ request }) => {
    expect(await readDocsIds(request)).toEqual(
      expect.arrayContaining(DOCS_PAGES.map(({ id }) => id)),
    );
  });

  for (const { id, heading } of DOCS_PAGES) {
    test(`${id} opens on its title`, async ({ page }) => {
      await openDocsPage(page, id);
      await expect(
        page.locator(DOCS_ROOT).getByRole('heading', { level: 1 }).first(),
      ).toHaveText(heading);
    });
  }

  test('no docs page, the guide or the hook pages, has a broken link', async ({
    page,
    request,
    baseURL,
  }) => {
    const entryIds = await readIndexIds(request);
    const origin = new URL(baseURL ?? '').origin;
    for (const id of await readDocsIds(request)) {
      await test.step(id, async () => {
        await openDocsPage(page, id);
        const report = checkLinks(await readPageLinks(page), entryIds, origin);
        expect.soft(report.broken, id).toEqual([]);
      });
    }
  });

  test('no docs page has a serious or critical axe violation', async ({
    page,
    request,
  }) => {
    for (const id of await readDocsIds(request)) {
      await test.step(id, async () => {
        await openDocsPage(page, id);
        const violations = await runAxeOnDocs(page);
        const { reported } = splitViolations(violations);
        if (reported.length > 0) console.warn(formatViolations(id, reported));
        expect.soft(violations.filter(isBlocking), id).toEqual([]);
      });
    }
  });

  test('the link check can fail: it finds a link to a page that does not exist', async ({
    page,
    request,
    baseURL,
  }) => {
    const entryIds = await readIndexIds(request);
    await openDocsPage(page, DOCS_PAGES[0].id);
    await page
      .locator(DOCS_ROOT)
      .evaluate(
        (root, html) => root.insertAdjacentHTML('beforeend', html),
        BROKEN_LINK_HTML,
      );
    const report = checkLinks(
      await readPageLinks(page),
      entryIds,
      new URL(baseURL ?? '').origin,
    );
    expect(report.broken).toHaveLength(1);
  });

  test('the axe check can fail: it finds an image with no text alternative', async ({
    page,
  }) => {
    await openDocsPage(page, DOCS_PAGES[0].id);
    await page
      .locator(DOCS_ROOT)
      .evaluate(
        (root, html) => root.insertAdjacentHTML('beforeend', html),
        BAD_IMAGE_HTML,
      );
    const violations = await runAxeOnDocs(page);
    expect(violations.filter(isBlocking).map(({ id }) => id)).toContain('image-alt');
  });
});
