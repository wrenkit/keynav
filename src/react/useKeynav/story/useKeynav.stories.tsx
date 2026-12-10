import type { Meta, StoryObj } from '@storybook/react-vite';
import { playgroundContent } from '@content/playground';
import type { PlaygroundDemoContent } from '@content/playground';
import { KeynavLayout } from '@core/enums';
import { getSpatialTargetId } from '@spatial';
import type { UseKeynavOptions } from '../types';
import { useKeynav } from '../useKeynav';

const { controls, ...demo } = playgroundContent;

function KeynavDemo({
  items,
  tiles,
  toolbarLabel,
  gridLabel,
  masonryLabel,
  focusedReadout,
  layout = KeynavLayout.Vertical,
  columns = 1,
  rtl,
  wrap,
  typeahead,
}: PlaygroundDemoContent &
  Pick<UseKeynavOptions, 'layout' | 'columns' | 'wrap' | 'rtl' | 'typeahead'>) {
  const masonry = layout === KeynavLayout.Spatial;
  const { containerProps, getItemProps, focusedId } = useKeynav({
    ids: (masonry ? tiles : items).map((item) => item.id),
    layout,
    // Without columns, the masonry behaves as a list until its tiles have a layout.
    columns: masonry ? undefined : columns,
    wrap,
    rtl,
    typeahead,
    spatialHandler: getSpatialTargetId,
  });
  const dir = rtl ? 'rtl' : 'ltr';

  return (
    <div className='keynav-playground'>
      {masonry ? (
        <div
          role='toolbar'
          aria-label={masonryLabel}
          dir={dir}
          className='keynav-playground__masonry'
          {...containerProps}
        >
          {tiles.map((tile) => (
            <button
              key={tile.id}
              type='button'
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
          role='toolbar'
          aria-label={toolbarLabel}
          aria-orientation={
            layout === KeynavLayout.Horizontal ? 'horizontal' : 'vertical'
          }
          dir={dir}
          className={`keynav-playground__list keynav-playground__list--${layout}`}
          {...containerProps}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type='button'
              className='keynav-playground__item'
              {...getItemProps(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <output className='keynav-playground__readout'>
        {focusedReadout.label}: {focusedId ?? focusedReadout.empty}
      </output>
    </div>
  );
}

const meta = {
  title: 'React/useKeynav',
  component: KeynavDemo,
  argTypes: {
    layout: {
      description: controls.layout,
      control: 'select',
      options: [
        KeynavLayout.Vertical,
        KeynavLayout.Horizontal,
        KeynavLayout.Grid,
        KeynavLayout.Spatial,
      ],
    },
    wrap: { description: controls.wrap, control: 'boolean' },
    rtl: { description: controls.rtl, control: 'boolean' },
    columns: { description: controls.columns, control: { type: 'number', min: 1 } },
    typeahead: { description: controls.typeahead, control: 'boolean' },
  },
  args: {
    ...demo,
    layout: KeynavLayout.Vertical,
    wrap: false,
    rtl: false,
    typeahead: true,
    columns: 4,
  },
} satisfies Meta<typeof KeynavDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

/** The spatial layout on tiles of uneven height: arrows go to the nearest tile on screen. */
export const Masonry: Story = { args: { layout: KeynavLayout.Spatial } };
