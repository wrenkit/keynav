import { describe, expect, it } from 'vitest';
import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import type { KeyLegendContent, KeyLegendGroup } from '@content/keyLegend';
import { FOCUS_TRAP_STORY_TITLE, KEYNAV_STORY_TITLE } from './constants';
import { pickLegendGroups } from './utils';

const group = (title: string): KeyLegendGroup => ({ title, rows: [] });

const CONTENT: KeyLegendContent = {
  heading: 'Keys',
  subtitle: 'Keys and what they do',
  keyColumn: 'Key',
  behaviorColumn: 'What it does',
  alternativeSeparator: 'or',
  layouts: {
    [KeynavLayout.Vertical]: group('vertical'),
    [KeynavLayout.Horizontal]: group('horizontal'),
    [KeynavLayout.Grid]: group('grid'),
    [KeynavLayout.Spatial]: group('spatial'),
  },
  typeahead: group('typeahead'),
  selection: {
    single: group('single'),
    replace: group('replace'),
    toggle: group('toggle'),
  },
  item: group('item'),
  editing: group('editing'),
  focusTrap: group('focus trap'),
};

const titles = (groups: KeyLegendGroup[]) => groups.map(({ title }) => title);

describe('pickLegendGroups', () => {
  describe('for the useKeynav stories', () => {
    it.each(Object.values(KeynavLayout))(
      'starts with the keys of the %s layout',
      (layout) => {
        const groups = pickLegendGroups(
          { title: KEYNAV_STORY_TITLE, args: { layout } },
          CONTENT,
        );
        expect(titles(groups)[0]).toBe(layout);
      },
    );

    it('follows the layout the control sets, so a new layout gives a new legend', () => {
      const pick = (layout: KeynavLayout) =>
        titles(
          pickLegendGroups({ title: KEYNAV_STORY_TITLE, args: { layout } }, CONTENT),
        );
      expect(pick(KeynavLayout.Vertical)).not.toEqual(pick(KeynavLayout.Grid));
    });

    it('adds typeahead and the item keys, and no selection, by default', () => {
      const groups = pickLegendGroups(
        { title: KEYNAV_STORY_TITLE, args: { layout: KeynavLayout.Vertical } },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['vertical', 'typeahead', 'item']);
    });

    it('leaves typeahead out when the control turns it off', () => {
      const groups = pickLegendGroups(
        {
          title: KEYNAV_STORY_TITLE,
          args: { layout: KeynavLayout.Grid, typeahead: false },
        },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['grid', 'item']);
    });

    it('adds the single selection keys for single selection', () => {
      const groups = pickLegendGroups(
        {
          title: KEYNAV_STORY_TITLE,
          args: { layout: KeynavLayout.Vertical, selection: KeynavSelection.Single },
        },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['vertical', 'typeahead', 'single', 'item']);
    });

    it.each([
      [SelectionModel.Replace, 'replace'],
      [SelectionModel.Toggle, 'toggle'],
    ])('adds the %s model keys for multiple selection', (selectionModel, expected) => {
      const groups = pickLegendGroups(
        {
          title: KEYNAV_STORY_TITLE,
          args: {
            layout: KeynavLayout.Vertical,
            selection: KeynavSelection.Multiple,
            selectionModel,
          },
        },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['vertical', 'typeahead', expected, 'item']);
    });

    it('uses the replace model when multiple selection has no model', () => {
      const groups = pickLegendGroups(
        {
          title: KEYNAV_STORY_TITLE,
          args: { layout: KeynavLayout.Vertical, selection: KeynavSelection.Multiple },
        },
        CONTENT,
      );
      expect(titles(groups)).toContain('replace');
    });

    it('adds the keys for a text field in an item when editing is on', () => {
      const groups = pickLegendGroups(
        {
          title: KEYNAV_STORY_TITLE,
          args: { layout: KeynavLayout.Vertical, editing: true },
        },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['vertical', 'typeahead', 'item', 'editing']);
    });

    it('shows nothing for a layout it does not know', () => {
      expect(
        pickLegendGroups(
          { title: KEYNAV_STORY_TITLE, args: { layout: 'diagonal' } },
          CONTENT,
        ),
      ).toEqual([]);
    });

    it('shows nothing when the story has no layout', () => {
      expect(
        pickLegendGroups({ title: KEYNAV_STORY_TITLE, args: {} }, CONTENT),
      ).toEqual([]);
    });
  });

  describe('for the useFocusTrap story', () => {
    it('shows the focus trap keys and nothing else', () => {
      const groups = pickLegendGroups(
        { title: FOCUS_TRAP_STORY_TITLE, args: {} },
        CONTENT,
      );
      expect(titles(groups)).toEqual(['focus trap']);
    });
  });

  it('shows nothing for a story that is neither', () => {
    expect(pickLegendGroups({ title: 'Other/Story', args: {} }, CONTENT)).toEqual([]);
  });
});
