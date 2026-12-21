import { REPORT_SCOPES } from '@reports/reportScope';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { playgroundContent } from '@content/playground';
import { KEYNAV_EVENT_ARGS, KEYNAV_EVENT_ARG_TYPES } from './storyEvents';
import type { KeynavEvents } from './storyEvents';
import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import { getSpatialTargetId } from '@spatial';
import type { UseKeynavOptions } from '../types';
import { useKeynav } from '../useKeynav';

const { controls, ...demo } = playgroundContent;

function KeynavDemo({
  layout = KeynavLayout.Vertical,
  columns = 1,
  rtl,
  wrap,
  typeahead,
  selection = KeynavSelection.None,
  selectionModel = SelectionModel.Replace,
  editing = false,
  onFocusedIdChange,
  onSelectedIdsChange,
  onActivate,
  onRename,
  onMenu,
}: Pick<
  UseKeynavOptions,
  'layout' | 'columns' | 'wrap' | 'rtl' | 'typeahead' | 'selection' | 'selectionModel'
> &
  KeynavEvents & { editing?: boolean }) {
  const {
    items,
    tiles,
    toolbarLabel,
    gridLabel,
    masonryLabel,
    focusedReadout,
    selectedReadout,
    actionsLog,
    editField,
  } = demo;
  const masonry = layout === KeynavLayout.Spatial;
  const [lastAction, setLastAction] = useState<string | null>(null);
  const logAction =
    (name: keyof typeof actionsLog.labels, handler?: (id: string) => void) =>
    (id: string) => {
      handler?.(id);
      setLastAction(`${actionsLog.labels[name]}: ${id}`);
    };
  const { containerProps, getItemProps, focusedId, selectedIds } = useKeynav({
    ids: (masonry ? tiles : items).map((item) => item.id),
    layout,
    // Without columns, the masonry behaves as a list until its tiles have a layout.
    columns: masonry ? undefined : columns,
    wrap,
    rtl,
    typeahead,
    selection,
    selectionModel,
    spatialHandler: getSpatialTargetId,
    onActivate: logAction('onActivate', onActivate),
    onRename: logAction('onRename', onRename),
    onMenu: logAction('onMenu', onMenu),
    onFocusedIdChange,
    onSelectedIdsChange,
  });
  const dir = rtl ? 'rtl' : 'ltr';
  // `aria-selected` is not valid on a toolbar's buttons, so a selectable list is a listbox.
  const selectable = selection !== KeynavSelection.None;
  const containerRole = selectable ? 'listbox' : 'toolbar';
  const itemRole = selectable ? 'option' : undefined;
  const multiselectable = selection === KeynavSelection.Multiple || undefined;

  return (
    <div className='keynav-playground'>
      {masonry ? (
        <div
          role={containerRole}
          aria-multiselectable={multiselectable}
          aria-label={masonryLabel}
          dir={dir}
          className='keynav-playground__masonry'
          {...containerProps}
        >
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type='button'
              role={itemRole}
              className='keynav-playground__item keynav-playground__tile'
              style={{ height: tile.height }}
              {...getItemProps(tile.id)}
            >
              {tile.label}
            </button>
          ))}
        </div>
      ) : layout === KeynavLayout.Grid ? (
        <div
          role='grid'
          aria-multiselectable={multiselectable}
          aria-label={gridLabel}
          dir={dir}
          className='keynav-playground__grid'
          {...containerProps}
        >
          {Array.from({ length: Math.ceil(items.length / columns) }, (_, row) => (
            <div key={row} role='row' className='keynav-playground__row'>
              {items.slice(row * columns, (row + 1) * columns).map((item) => (
                <div
                  key={item.id}
                  role='gridcell'
                  className='keynav-playground__item'
                  {...getItemProps(item.id)}
                >
                  {item.label}
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div
          role={containerRole}
          aria-multiselectable={multiselectable}
          aria-label={toolbarLabel}
          aria-orientation={
            layout === KeynavLayout.Horizontal ? 'horizontal' : 'vertical'
          }
          dir={dir}
          className={`keynav-playground__list keynav-playground__list--${layout}`}
          {...containerProps}
        >
          {items.map((item) =>
            // A text field cannot sit inside a button, so this one item is a div.
            editing && item.id === editField.itemId ? (
              <div
                key={item.id}
                role={itemRole}
                className='keynav-playground__item'
                {...getItemProps(item.id)}
              >
                {item.label}
                <input type='text' aria-label={editField.label} />
              </div>
            ) : (
              <button
                key={item.id}
                type='button'
                role={itemRole}
                className='keynav-playground__item'
                {...getItemProps(item.id)}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
      <output className='keynav-playground__readout'>
        {focusedReadout.label}: {focusedId ?? focusedReadout.empty}
      </output>
      {selectable && (
        <output className='keynav-playground__readout'>
          {selectedReadout.label}:{' '}
          {selectedIds.length > 0 ? selectedIds.join(', ') : selectedReadout.empty}
        </output>
      )}
      <div
        role='log'
        aria-label={actionsLog.label}
        className='keynav-playground__readout'
      >
        {actionsLog.label}: {lastAction ?? actionsLog.empty}
      </div>
    </div>
  );
}

const meta = {
  parameters: { reportScope: REPORT_SCOPES.keynavPlayground },
  title: 'React/useKeynav',
  component: KeynavDemo,
  argTypes: {
    layout: {
      description: controls.layout,
      control: 'inline-radio',
      options: [
        KeynavLayout.Vertical,
        KeynavLayout.Horizontal,
        KeynavLayout.Grid,
        KeynavLayout.Spatial,
      ],
      table: { category: 'Options', defaultValue: { summary: 'vertical' } },
    },
    wrap: {
      description: controls.wrap,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
    rtl: {
      description: controls.rtl,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'false' } },
    },
    columns: {
      description: controls.columns,
      control: { type: 'number', min: 1, max: 12 },
      table: { category: 'Options', defaultValue: { summary: '4' } },
    },
    selection: {
      description: controls.selection,
      control: 'inline-radio',
      options: [KeynavSelection.None, KeynavSelection.Single, KeynavSelection.Multiple],
      table: { category: 'Options', defaultValue: { summary: 'none' } },
    },
    selectionModel: {
      description: controls.selectionModel,
      control: 'inline-radio',
      options: [SelectionModel.Replace, SelectionModel.Toggle],
      table: { category: 'Options', defaultValue: { summary: 'replace' } },
    },
    typeahead: {
      description: controls.typeahead,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
    editing: {
      description: controls.editing,
      control: 'boolean',
      table: { category: 'Demo', defaultValue: { summary: 'false' } },
    },
    ...KEYNAV_EVENT_ARG_TYPES,
  },
  args: {
    ...KEYNAV_EVENT_ARGS,
    layout: KeynavLayout.Vertical,
    wrap: false,
    rtl: false,
    typeahead: true,
    selection: KeynavSelection.None,
    selectionModel: SelectionModel.Replace,
    editing: false,
    columns: 4,
  },
} satisfies Meta<typeof KeynavDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Tab from the top of the page moves focus to the first item of the list. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByText(demo.items[0].label)).toHaveFocus();
  },
};

/** The spatial layout on tiles of uneven height: arrows go to the nearest tile on screen. */
export const Masonry: Story = {
  parameters: { reportScope: REPORT_SCOPES.masonry },
  args: { layout: KeynavLayout.Spatial },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByText(demo.tiles[0].label)).toHaveFocus();
  },
};

/** A text field inside one item: while focus is in it, the collection keys are paused. */
export const Editing: Story = {
  parameters: { reportScope: REPORT_SCOPES.editing },
  args: { editing: true },
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByText(demo.items[0].label)).toHaveFocus();
  },
};
