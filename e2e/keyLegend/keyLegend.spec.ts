import { expect, test } from '@playwright/test';
import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import { openStory } from '../storybook';
import {
  EDITING_STORY_ID,
  KEYNAV_DOCS_ID,
  MASONRY_STORY_ID,
  PLAYGROUND_STORY_ID,
  TRAP_STORY_ID,
} from './constants';
import { keyLegendContent } from './content';
import {
  getLayoutControl,
  getLegendTables,
  openDocsPage,
  readLegendTitles,
} from './utils';

const { layouts, typeahead, selection, item, editing, focusTrap } = keyLegendContent;

const titleOf = ({ title }: { title: string }) => title;

test.describe('key legend: the keys of the layout under each demo', () => {
  for (const layout of Object.values(KeynavLayout)) {
    test(`the ${layout} layout shows its own keys, then typeahead and the item keys`, async ({
      page,
    }) => {
      await openStory(page, PLAYGROUND_STORY_ID, { layout });
      expect(await readLegendTitles(page)).toEqual(
        [layouts[layout], typeahead, item].map(titleOf),
      );
      for (const { keys, behavior } of layouts[layout].rows) {
        const row = getLegendTables(page)
          .getByRole('row')
          .filter({ hasText: behavior });
        await expect(row, behavior).toHaveCount(1);
        for (const key of keys)
          await expect(row.locator('kbd', { hasText: key })).toBeVisible();
      }
    });
  }

  test('the legend is named, and nothing in it can take focus', async ({ page }) => {
    await openStory(page, PLAYGROUND_STORY_ID);
    const region = page.getByRole('region', { name: keyLegendContent.heading });
    await expect(region).toBeVisible();
    await expect(
      region.locator('a, button, input, select, textarea, [tabindex]'),
    ).toHaveCount(0);
  });

  test('the Masonry story shows the spatial layout keys', async ({ page }) => {
    await openStory(page, MASONRY_STORY_ID);
    expect((await readLegendTitles(page))[0]).toBe(layouts[KeynavLayout.Spatial].title);
  });

  test('turning typeahead off takes its keys out', async ({ page }) => {
    await openStory(page, PLAYGROUND_STORY_ID, { typeahead: false });
    expect(await readLegendTitles(page)).toEqual(
      [layouts[KeynavLayout.Vertical], item].map(titleOf),
    );
  });

  test('single selection adds its keys', async ({ page }) => {
    await openStory(page, PLAYGROUND_STORY_ID, { selection: KeynavSelection.Single });
    expect(await readLegendTitles(page)).toContain(selection.single.title);
  });

  for (const [model, group] of [
    [SelectionModel.Replace, selection.replace],
    [SelectionModel.Toggle, selection.toggle],
  ] as const) {
    test(`multiple selection in the ${model} model adds only that model's keys`, async ({
      page,
    }) => {
      await openStory(page, PLAYGROUND_STORY_ID, {
        selection: KeynavSelection.Multiple,
        selectionModel: model,
      });
      const titles = await readLegendTitles(page);
      expect(titles).toContain(group.title);
      expect(titles).not.toContain(
        (model === SelectionModel.Replace ? selection.toggle : selection.replace).title,
      );
    });
  }

  test('the Editing story adds the keys for a text field in an item', async ({
    page,
  }) => {
    await openStory(page, EDITING_STORY_ID);
    expect(await readLegendTitles(page)).toContain(editing.title);
  });

  test('the focus trap story shows the keys of the trap', async ({ page }) => {
    await openStory(page, TRAP_STORY_ID);
    expect(await readLegendTitles(page)).toEqual([focusTrap.title]);
  });

  test('changing the layout control changes the legend without reloading the page', async ({
    page,
  }) => {
    await openDocsPage(page, KEYNAV_DOCS_ID);
    await page.evaluate(() => Object.assign(window, { legendNeverReloaded: true }));
    expect((await readLegendTitles(page))[0]).toBe(
      layouts[KeynavLayout.Vertical].title,
    );

    for (const layout of [
      KeynavLayout.Grid,
      KeynavLayout.Horizontal,
      KeynavLayout.Spatial,
    ]) {
      await getLayoutControl(page).selectOption(layout);
      await expect
        .poll(async () => (await readLegendTitles(page))[0], { message: layout })
        .toBe(layouts[layout].title);
    }
    expect(
      await page.evaluate(() => 'legendNeverReloaded' in window),
      'the page was reloaded',
    ).toBe(true);
  });
});
