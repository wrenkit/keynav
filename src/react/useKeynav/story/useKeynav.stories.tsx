import type { Meta, StoryObj } from '@storybook/react-vite';
import { playgroundContent } from '@content/playground';
import type { PlaygroundDemoContent } from '@content/playground';
import { KeynavLayout } from '@core/enums';
import type { UseKeynavOptions } from '../types';
import { useKeynav } from '../useKeynav';

const { controls, ...demo } = playgroundContent;

function KeynavDemo({
  items,
  toolbarLabel,
  gridLabel,
  focusedReadout,
  layout = KeynavLayout.Vertical,
  columns = 1,
  rtl,
  wrap,
}: PlaygroundDemoContent &
  Pick<UseKeynavOptions, 'layout' | 'columns' | 'wrap' | 'rtl'>) {
  const { containerProps, getItemProps, focusedId } = useKeynav({
    ids: items.map((item) => item.id),
    layout,
    columns,
    wrap,
    rtl,
  });
  const dir = rtl ? 'rtl' : 'ltr';

  return (
    <div className='keynav-playground'>
      {layout === KeynavLayout.Grid ? (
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
      options: [KeynavLayout.Vertical, KeynavLayout.Horizontal, KeynavLayout.Grid],
    },
    wrap: { description: controls.wrap, control: 'boolean' },
    rtl: { description: controls.rtl, control: 'boolean' },
    columns: { description: controls.columns, control: { type: 'number', min: 1 } },
  },
  args: {
    ...demo,
    layout: KeynavLayout.Vertical,
    wrap: false,
    rtl: false,
    columns: 4,
  },
} satisfies Meta<typeof KeynavDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
