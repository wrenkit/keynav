import { REPORT_SCOPES } from '@reports/reportScope';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { showcasesContent } from '@content/showcases';
import { KeyLegendGroupOptions } from '@decorators/KeyLegend';
import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import { getSpatialTargetId } from '@spatial';
import { useKeynav } from '../useKeynav';
import { DynamicItems } from './DynamicItems';
import { KEYNAV_EVENT_ARGS, KEYNAV_EVENT_ARG_TYPES } from './storyEvents';
import type { KeynavEvents } from './storyEvents';

const content = showcasesContent;

interface Item {
  id: string;
  label: string;
}

interface CollectionProps extends KeynavEvents {
  items: Item[];
  label: string;
  layout?: KeynavLayout;
  columns?: number;
  wrap?: boolean;
  rtl?: boolean;
  typeahead?: boolean;
  selection?: KeynavSelection;
  selectionModel?: SelectionModel;
  disabledIds?: string[];
  showTypeahead?: boolean;
  showCount?: boolean;
}

/** One collection rendered with `useKeynav`, used by the focused playground stories. */
function Collection({
  items,
  label,
  layout = KeynavLayout.Vertical,
  columns,
  wrap,
  rtl,
  typeahead = true,
  selection = KeynavSelection.None,
  selectionModel = SelectionModel.Replace,
  disabledIds,
  showTypeahead = false,
  showCount = false,
  onFocusedIdChange,
  onSelectedIdsChange,
  onActivate,
  onRename,
  onMenu,
}: CollectionProps) {
  const [typed, setTyped] = useState('');
  const typedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const grid = layout === KeynavLayout.Grid;
  const selectable = selection !== KeynavSelection.None;
  const { containerProps, getItemProps, focusedId, selectedIds } = useKeynav({
    ids: items.map((item) => item.id),
    layout,
    columns: grid ? columns : undefined,
    wrap,
    rtl,
    typeahead,
    selection,
    selectionModel,
    disabledIds,
    spatialHandler: getSpatialTargetId,
    onFocusedIdChange,
    onSelectedIdsChange,
    onActivate,
    onRename,
    onMenu,
  });

  useEffect(() => () => clearTimeout(typedTimer.current), []);

  const onKeyDown: typeof containerProps.onKeyDown = (event) => {
    containerProps.onKeyDown(event);
    if (!showTypeahead) return;
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      setTyped((previous) => previous + event.key);
      clearTimeout(typedTimer.current);
      typedTimer.current = setTimeout(() => setTyped(''), 500);
    }
  };

  const dir = rtl ? 'rtl' : 'ltr';
  const itemRole = selectable ? 'option' : undefined;
  const disabled = new Set(disabledIds ?? []);

  return (
    <div className='keynav-playground'>
      {grid ? (
        <div
          role='grid'
          aria-label={label}
          aria-multiselectable={selection === KeynavSelection.Multiple || undefined}
          dir={dir}
          className='keynav-playground__grid'
          {...containerProps}
          onKeyDown={onKeyDown}
        >
          {Array.from(
            { length: Math.ceil(items.length / (columns ?? 1)) },
            (_, row) => (
              <div key={row} role='row' className='keynav-playground__row'>
                {items
                  .slice(row * (columns ?? 1), (row + 1) * (columns ?? 1))
                  .map((item) => (
                    <div
                      key={item.id}
                      role='gridcell'
                      className='keynav-playground__item'
                      aria-disabled={disabled.has(item.id) || undefined}
                      {...getItemProps(item.id)}
                    >
                      {item.label}
                    </div>
                  ))}
              </div>
            ),
          )}
        </div>
      ) : (
        <div
          role={selectable ? 'listbox' : 'toolbar'}
          aria-label={label}
          aria-multiselectable={selection === KeynavSelection.Multiple || undefined}
          aria-orientation={
            layout === KeynavLayout.Horizontal ? 'horizontal' : 'vertical'
          }
          dir={dir}
          className={`keynav-playground__list keynav-playground__list--${layout}`}
          {...containerProps}
          onKeyDown={onKeyDown}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type='button'
              role={itemRole}
              className='keynav-playground__item'
              aria-disabled={disabled.has(item.id) || undefined}
              {...getItemProps(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <output className='keynav-playground__readout'>
        {content.focusedReadout.label}: {focusedId ?? content.focusedReadout.empty}
      </output>
      {showTypeahead && (
        <output className='keynav-playground__readout' aria-live='polite'>
          {content.typeaheadReadout.label}: {typed || content.typeaheadReadout.empty}
        </output>
      )}
      {selectable && (
        <output className='keynav-playground__readout'>
          {content.selectedReadout.label}:{' '}
          {selectedIds.length > 0
            ? selectedIds.join(', ')
            : content.selectedReadout.empty}
        </output>
      )}
      {selectable && showCount && (
        <output className='keynav-playground__readout'>
          {content.countReadout.label}: {selectedIds.length}
        </output>
      )}
    </div>
  );
}

const meta = {
  title: 'React/useKeynav',
  component: Collection,
  subcomponents: { DynamicItems },
  args: { ...KEYNAV_EVENT_ARGS },
  argTypes: { ...KEYNAV_EVENT_ARG_TYPES },
} satisfies Meta<typeof Collection>;

export default meta;

type Story = StoryObj<typeof meta>;

const tabToFirst =
  (label: string) =>
  async ({ canvas }: { canvas: { getByText: (text: string) => HTMLElement } }) => {
    await userEvent.tab();
    await expect(canvas.getByText(label)).toHaveFocus();
  };

/** A vertical list. Spam is disabled and skipped. */
export const VerticalList: Story = {
  args: {
    items: content.vertical.items,
    label: content.vertical.label,
    layout: KeynavLayout.Vertical,
    disabledIds: content.vertical.disabledIds,
    wrap: false,
  },
  argTypes: {
    wrap: {
      description: content.controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
    items: { table: { disable: true } },
    label: { table: { disable: true } },
    layout: { table: { disable: true } },
    disabledIds: { table: { disable: true } },
  },
  parameters: {
    reportScope: REPORT_SCOPES.verticalList,
    keyLegend: [KeyLegendGroupOptions.Vertical],
  },
  play: tabToFirst(content.vertical.items[0].label),
};

/** A horizontal toolbar. The rtl control swaps Arrow Left and Arrow Right. */
export const HorizontalToolbar: Story = {
  args: {
    items: content.toolbar.items,
    label: content.toolbar.label,
    layout: KeynavLayout.Horizontal,
    rtl: false,
    wrap: true,
  },
  argTypes: {
    rtl: {
      description: content.controls.rtl,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
    wrap: {
      description: content.controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
    items: { table: { disable: true } },
    label: { table: { disable: true } },
    layout: { table: { disable: true } },
  },
  parameters: {
    reportScope: REPORT_SCOPES.horizontalToolbar,
    keyLegend: [KeyLegendGroupOptions.Horizontal],
  },
  play: tabToFirst(content.toolbar.items[0].label),
};

/** A four-column month grid. */
export const Grid: Story = {
  args: {
    items: content.grid.items,
    label: content.grid.label,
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
    items: { table: { disable: true } },
    label: { table: { disable: true } },
    layout: { table: { disable: true } },
  },
  parameters: {
    reportScope: REPORT_SCOPES.grid,
    keyLegend: [KeyLegendGroupOptions.Grid],
  },
  play: tabToFirst(content.grid.items[0].label),
};

/** Twenty fruits. Type a prefix, or repeat a letter to cycle. */
export const Typeahead: Story = {
  args: {
    items: content.typeahead.items,
    label: content.typeahead.label,
    layout: KeynavLayout.Vertical,
    typeahead: true,
    showTypeahead: true,
  },
  argTypes: {
    typeahead: {
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
    items: { table: { disable: true } },
    label: { table: { disable: true } },
    layout: { table: { disable: true } },
    showTypeahead: { table: { disable: true } },
  },
  parameters: {
    reportScope: REPORT_SCOPES.typeahead,
    keyLegend: [KeyLegendGroupOptions.Vertical, KeyLegendGroupOptions.Typeahead],
  },
  play: tabToFirst(content.typeahead.items[0].label),
};

/** Single and multiple selection, with a live count. */
export const Selection: Story = {
  args: {
    items: content.selection.items,
    label: content.selection.label,
    layout: KeynavLayout.Vertical,
    selection: KeynavSelection.Multiple,
    selectionModel: SelectionModel.Replace,
    showCount: true,
  },
  argTypes: {
    selection: {
      description: content.controls.selection,
      control: 'inline-radio',
      options: [KeynavSelection.Single, KeynavSelection.Multiple],
      table: { category: 'Options', defaultValue: { summary: 'multiple' } },
    },
    selectionModel: {
      description: content.controls.selectionModel,
      control: 'inline-radio',
      options: [SelectionModel.Replace, SelectionModel.Toggle],
      table: { category: 'Options', defaultValue: { summary: 'replace' } },
    },
    items: { table: { disable: true } },
    label: { table: { disable: true } },
    layout: { table: { disable: true } },
    showCount: { table: { disable: true } },
  },
  parameters: {
    reportScope: REPORT_SCOPES.selection,
    keyLegend: [KeyLegendGroupOptions.Vertical, KeyLegendGroupOptions.Selection],
  },
  play: tabToFirst(content.selection.items[0].label),
};

/** Add, remove or disable items, and watch focus recover when the focused item goes away. */
export const DynamicItemsStory: Story = {
  name: 'Dynamic Items',
  args: { items: content.dynamic.items, label: content.dynamic.label },
  render: (args) => <DynamicItems {...args} />,
  parameters: {
    reportScope: REPORT_SCOPES.dynamicItems,
    controls: { disable: true },
    keyLegend: [KeyLegendGroupOptions.Vertical],
  },
  play: async ({ canvas }) => {
    // Four toolbar buttons come before the list in the tab order.
    for (let step = 0; step < 5; step += 1) await userEvent.tab();
    await expect(canvas.getByText(content.dynamic.items[0].label)).toHaveFocus();
  },
};
