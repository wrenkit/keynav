import { REPORT_SCOPES } from '@reports/reportScope';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { action } from 'storybook/actions';
import { expect, userEvent, waitFor } from 'storybook/test';
import { coreDemosContent } from '@content/coreDemos';
import { KeynavLayout, KeynavSelection } from '@core/enums';
import { KeyLegendGroupOptions } from '@decorators/KeyLegend';
import { VanillaKeynav } from '@demos/VanillaKeynav';
import type { VanillaActions } from '@demos/VanillaKeynav/types';

const content = coreDemosContent;

/** The action handlers every vanilla keynav demo logs to the Actions panel. */
const keynavActions: VanillaActions = {
  onFocusedIdChange: action('onFocusedIdChange'),
  onSelectedIdsChange: action('onSelectedIdsChange'),
  onActivate: action('onActivate'),
};

const meta = {
  title: 'Core/createKeynav',
  component: VanillaKeynav,
  argTypes: {
    label: { table: { disable: true } },
    items: { table: { disable: true } },
    tiles: { table: { disable: true } },
    layout: { table: { disable: true } },
    selection: { table: { disable: true } },
    focusedReadout: { table: { disable: true } },
    selectedReadout: { table: { disable: true } },
    actions: { table: { disable: true } },
    revision: { table: { disable: true } },
    rtl: { table: { disable: true } },
    typeahead: { table: { disable: true } },
    disabledIds: { table: { disable: true } },
    withTypeahead: { table: { disable: true } },
    withSelection: { table: { disable: true } },
  },
} satisfies Meta<typeof VanillaKeynav>;

export default meta;

type Story = StoryObj<typeof meta>;

const shared = {
  focusedReadout: content.focusedReadout,
  actions: keynavActions,
};

/** A vertical list built with plain DOM APIs on `createKeynav`: Up, Down, Home and End. */
export const VanillaList: Story = {
  args: {
    ...shared,
    label: content.list.label,
    items: content.list.items,
    layout: KeynavLayout.Vertical,
    wrap: false,
  },
  argTypes: {
    columns: { table: { disable: true } },
    wrap: {
      description: content.controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
  },
  parameters: {
    reportScope: REPORT_SCOPES.coreLinear,
    keyLegend: [KeyLegendGroupOptions.Vertical],
  },
  play: async ({ canvas }) => {
    // The vanilla demo is mounted into its host in an effect, after the first render.
    await waitFor(() =>
      expect(
        document.querySelectorAll('.vanilla-demo .keynav-playground__item').length,
      ).toBeGreaterThan(0),
    );
    await userEvent.tab();
    await expect(canvas.getByText(content.list.items[0].label)).toHaveFocus();
  },
};

/** A four-column grid on `createKeynav`: the four arrows, Home, End and Page Up and Page Down. */
export const VanillaGrid: Story = {
  args: {
    ...shared,
    label: content.grid.label,
    items: content.grid.items,
    layout: KeynavLayout.Grid,
    columns: content.grid.columns,
    wrap: false,
  },
  argTypes: {
    wrap: {
      description: content.controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
    columns: {
      description: content.controls.columns,
      control: { type: 'number', min: 1, max: 8 },
      table: { category: 'Options', defaultValue: { summary: '4' } },
    },
  },
  parameters: {
    reportScope: REPORT_SCOPES.coreGrid,
    keyLegend: [KeyLegendGroupOptions.Grid],
  },
  play: async ({ canvas }) => {
    // The vanilla demo is mounted into its host in an effect, after the first render.
    await waitFor(() =>
      expect(
        document.querySelectorAll('.vanilla-demo .keynav-playground__item').length,
      ).toBeGreaterThan(0),
    );
    await userEvent.tab();
    await expect(canvas.getByText(content.grid.items[0].label)).toHaveFocus();
  },
};

/** Tiles of uneven height on the spatial layout, with `getSpatialTargetId` from `@wrenkit/keynav/spatial`. */
export const VanillaSpatial: Story = {
  args: {
    ...shared,
    label: content.spatial.label,
    items: [],
    tiles: content.spatial.tiles,
    layout: KeynavLayout.Spatial,
    wrap: true,
  },
  argTypes: {
    columns: { table: { disable: true } },
    wrap: {
      description: content.controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
  },
  parameters: {
    reportScope: REPORT_SCOPES.coreSpatial,
    keyLegend: [KeyLegendGroupOptions.Spatial],
  },
  play: async ({ canvas }) => {
    // The vanilla demo is mounted into its host in an effect, after the first render.
    await waitFor(() =>
      expect(
        document.querySelectorAll('.vanilla-demo .keynav-playground__item').length,
      ).toBeGreaterThan(0),
    );
    await userEvent.tab();
    await expect(canvas.getByText(content.spatial.tiles[0].label)).toHaveFocus();
  },
};

/** Multiple selection and typeahead on `createKeynav`, with `createSelection` and `createTypeahead`. */
export const VanillaSelectionAndTypeahead: Story = {
  args: {
    ...shared,
    label: content.selection.label,
    items: content.selection.items,
    layout: KeynavLayout.Vertical,
    selection: KeynavSelection.Multiple,
    selectedReadout: content.selectedReadout,
  },
  parameters: {
    reportScope: REPORT_SCOPES.coreSelectionTypeahead,
    controls: { disable: true },
    keyLegend: [
      KeyLegendGroupOptions.Vertical,
      KeyLegendGroupOptions.Typeahead,
      KeyLegendGroupOptions.Selection,
    ],
  },
  play: async ({ canvas }) => {
    // The vanilla demo is mounted into its host in an effect, after the first render.
    await waitFor(() =>
      expect(
        document.querySelectorAll('.vanilla-demo .keynav-playground__item').length,
      ).toBeGreaterThan(0),
    );
    await userEvent.tab();
    await expect(canvas.getByText(content.selection.items[0].label)).toHaveFocus();
  },
};
