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
          await expect(
            row.locator('.doc-keycaps[data-keys="' + key + '"]'),
            key,
          ).toBeVisible();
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

test.describe('key legend: cross-platform keycaps, a full-width card, and stacked groups', () => {
  const SELECTION_TYPEAHEAD_STORY_ID =
    'core-createkeynav--vanilla-selection-and-typeahead';

  test('the focus trap keys are drawn as separate keycaps with key symbols', async ({
    page,
  }) => {
    await openStory(page, TRAP_STORY_ID);
    const combos = page.locator('.key-legend .doc-keycaps');
    await expect(combos).toHaveCount(3);
    expect(
      await combos.evaluateAll((nodes) =>
        nodes.map((node) =>
          [...node.querySelectorAll('kbd')].map((cap) => cap.textContent).join(' + '),
        ),
      ),
    ).toEqual(['⇥Tab', '⇧Shift + ⇥Tab', '⎋Esc']);
    expect(
      await combos.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label')),
      ),
    ).toEqual(['Tab', 'Shift + Tab', 'Escape']);
  });

  test('arrow keys are drawn as arrows, and a platform modifier shows macOS and Windows/Linux', async ({
    page,
  }) => {
    await openStory(page, PLAYGROUND_STORY_ID, {
      layout: KeynavLayout.Grid,
      selection: KeynavSelection.Multiple,
      selectionModel: SelectionModel.Replace,
    });
    const legend = page.locator('.key-legend');
    await expect(
      legend.locator('.doc-keycaps[data-keys="Down"] .doc-keycap__glyph'),
    ).toHaveText(['↓']);
    const selectAll = legend.locator('.doc-keycaps[data-keys="Ctrl/Cmd+A"]').first();
    expect(await selectAll.locator('kbd').allTextContents()).toEqual([
      '⌘Cmd',
      'Ctrl',
      'A',
    ]);
    await expect(selectAll).toHaveAttribute(
      'aria-label',
      'Command on macOS or Control on Windows and Linux + A',
    );
  });

  for (const storyId of [
    TRAP_STORY_ID,
    PLAYGROUND_STORY_ID,
    SELECTION_TYPEAHEAD_STORY_ID,
  ]) {
    test(storyId + ': the card spans the full width of the story', async ({ page }) => {
      await openStory(page, storyId);
      const legend = await page.locator('.key-legend').boundingBox();
      const wrapper = await page.locator('.story-with-legend').boundingBox();
      expect(legend).not.toBeNull();
      expect(wrapper).not.toBeNull();
      expect(Math.abs(legend!.width - wrapper!.width)).toBeLessThanOrEqual(1);
    });
  }

  test('groups of a multi-group legend are stacked, each on its own full-width row', async ({
    page,
  }) => {
    await openStory(page, SELECTION_TYPEAHEAD_STORY_ID);
    const groups = await page
      .locator('.key-legend__group')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getBoundingClientRect().toJSON() as DOMRect),
      );
    expect(groups.length).toBeGreaterThan(1);
    for (const [index, group] of groups.entries()) {
      // Every group is as wide as the first: one column, not side-by-side columns.
      expect(Math.abs(group.width - groups[0].width)).toBeLessThanOrEqual(1);
      expect(Math.abs(group.left - groups[0].left)).toBeLessThanOrEqual(1);
      if (index > 0) {
        expect(group.top).toBeGreaterThanOrEqual(groups[index - 1].bottom);
      }
    }
  });
});

test.describe('docs keycaps: the same cross-platform keycaps in the docs tables', () => {
  test('the useKeynav docs draw Mod as the macOS and the Windows/Linux key', async ({
    page,
  }) => {
    await page.goto('/iframe.html?id=react-usekeynav--docs&viewMode=docs');
    const mod = page.locator('.sbdocs .doc-keycaps[data-keys="Mod+A"]').first();
    await mod.waitFor();
    expect(await mod.locator('kbd').allTextContents()).toEqual(['⌘Cmd', 'Ctrl', 'A']);
  });
});
