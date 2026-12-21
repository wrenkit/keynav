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
import { chooseLayout, getLegendRows, openDocsPage, readLegendTitles } from './utils';

const { layouts, typeahead, selection, item, editing, focusTrap } = keyLegendContent;

const titleOf = ({ title }: { title: string }) => title;

test.describe('key legend: the keys of the playground, in a card above it', () => {
  for (const layout of Object.values(KeynavLayout)) {
    test(`the ${layout} layout shows its own keys, then typeahead and the item keys`, async ({
      page,
    }) => {
      await openStory(page, PLAYGROUND_STORY_ID, { layout });
      expect(await readLegendTitles(page)).toEqual(
        [layouts[layout], typeahead, item].map(titleOf),
      );
      for (const { keys, behavior } of layouts[layout].rows) {
        const row = getLegendRows(page).filter({ hasText: behavior });
        await expect(row, behavior).toHaveCount(1);
        for (const key of keys)
          await expect(row.locator('kbd', { hasText: key })).toBeVisible();
      }
    });
  }

  test('the legend is named, and nothing in it can take focus', async ({ page }) => {
    await openStory(page, PLAYGROUND_STORY_ID);
    const region = page.locator('.key-legend');
    await expect(
      region.getByRole('heading', { level: 2, name: keyLegendContent.heading }),
    ).toBeVisible();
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
      await chooseLayout(page, layout);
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

test.describe('key legend: above each playground, with only the keys that playground uses', () => {
  const { layouts, typeahead, selection, item, editing, focusTrap } = keyLegendContent;
  const scoped: [string, string[]][] = [
    ['react-usekeynav--vertical-list', [layouts[KeynavLayout.Vertical].title]],
    ['react-usekeynav--horizontal-toolbar', [layouts[KeynavLayout.Horizontal].title]],
    ['react-usekeynav--grid', [layouts[KeynavLayout.Grid].title]],
    [
      'react-usekeynav--typeahead',
      [layouts[KeynavLayout.Vertical], typeahead].map(titleOf),
    ],
    [
      'react-usekeynav--selection',
      [layouts[KeynavLayout.Vertical], selection.replace].map(titleOf),
    ],
    [
      'react-usekeynav--editing',
      [layouts[KeynavLayout.Vertical], item, editing].map(titleOf),
    ],
    ['react-usekeynav--dynamic-items-story', [layouts[KeynavLayout.Vertical].title]],
    ['react-usefocustrap--nested-dialogs-story', [focusTrap.title]],
    ['core-createkeynav--vanilla-list', [layouts[KeynavLayout.Vertical].title]],
    ['core-createkeynav--vanilla-grid', [layouts[KeynavLayout.Grid].title]],
    ['core-createkeynav--vanilla-spatial', [layouts[KeynavLayout.Spatial].title]],
    [
      'core-createkeynav--vanilla-selection-and-typeahead',
      [layouts[KeynavLayout.Vertical], typeahead, selection.replace].map(titleOf),
    ],
    ['core-createfocustrap--vanilla-dialog-trap', [focusTrap.title]],
  ];

  for (const [storyId, titles] of scoped) {
    test(`${storyId} shows only its own key groups`, async ({ page }) => {
      await openStory(page, storyId);
      expect(await readLegendTitles(page)).toEqual(titles);
    });

    test(`${storyId} puts the legend card above the demo`, async ({ page }) => {
      await openStory(page, storyId);
      const legendBox = await page.locator('.key-legend').boundingBox();
      const demoBox = await page
        .locator('.keynav-playground, .focus-trap-demo')
        .first()
        .boundingBox();
      expect(legendBox).not.toBeNull();
      expect(demoBox).not.toBeNull();
      expect(legendBox!.y + legendBox!.height).toBeLessThanOrEqual(demoBox!.y + 1);
    });
  }
});
