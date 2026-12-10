import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { playgroundContent } from '@content/playground';
import { KeynavLayout } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { composeStories } from '@storybook/react-vite';
import * as stories from './story/useKeynav.stories';
import * as examples from './story/example';

const { Playground } = composeStories(stories);

const { items, toolbarLabel, gridLabel, focusedReadout } = playgroundContent;
const FIRST = items[0];
const SECOND = items[1];
const GRID_COLUMNS = 3;

function keyboard(key: KeyboardKey) {
  return `{${key}}`;
}

function getReadout() {
  return screen.getByRole('status');
}

describe('playground content', () => {
  it('has enough items with unique ids and non-empty labels to show a grid', () => {
    expect(items.length).toBeGreaterThan(GRID_COLUMNS * 2);
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    for (const item of items) expect(item.label.trim()).not.toBe('');
  });

  it('describes every control from content', () => {
    expect(Object.keys(playgroundContent.controls).sort()).toEqual([
      'columns',
      'layout',
      'rtl',
      'wrap',
    ]);
  });
});

describe('Playground story: list layouts', () => {
  it('renders a named toolbar with every item label from content', () => {
    render(<Playground />);
    const toolbar = screen.getByRole('toolbar', { name: toolbarLabel });
    expect(toolbar).toHaveAttribute('aria-orientation', 'vertical');
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(
      items.map((item) => item.label),
    );
  });

  it('puts exactly one item in the tab order', () => {
    render(<Playground />);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    expect(buttons.filter((button) => button.tabIndex === 0)).toEqual([buttons[0]]);
  });

  it('moves focus with ArrowDown and shows the focused id in the readout', async () => {
    const user = userEvent.setup();
    render(<Playground />);
    expect(getReadout()).toHaveTextContent(focusedReadout.label);
    expect(getReadout()).toHaveTextContent(focusedReadout.empty);

    await user.tab();
    expect(screen.getByRole('button', { name: FIRST.label })).toHaveFocus();

    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByRole('button', { name: SECOND.label })).toHaveFocus();
    expect(getReadout()).toHaveTextContent(SECOND.id);
  });

  it('uses ArrowRight, not ArrowDown, when the layout is horizontal', async () => {
    const user = userEvent.setup();
    render(<Playground layout={KeynavLayout.Horizontal} />);
    expect(screen.getByRole('toolbar')).toHaveAttribute(
      'aria-orientation',
      'horizontal',
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByRole('button', { name: FIRST.label })).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByRole('button', { name: SECOND.label })).toHaveFocus();
  });

  it('reads right to left when rtl is on', async () => {
    const user = userEvent.setup();
    render(<Playground layout={KeynavLayout.Horizontal} rtl />);
    expect(screen.getByRole('toolbar')).toHaveAttribute('dir', 'rtl');
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowLeft));
    expect(screen.getByRole('button', { name: SECOND.label })).toHaveFocus();
  });

  it('wraps from the last item to the first when wrap is on', async () => {
    const user = userEvent.setup();
    render(<Playground wrap />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowUp));
    expect(
      screen.getByRole('button', { name: items[items.length - 1].label }),
    ).toHaveFocus();
  });

  it('does not wrap when wrap is off', async () => {
    const user = userEvent.setup();
    render(<Playground wrap={false} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowUp));
    expect(screen.getByRole('button', { name: FIRST.label })).toHaveFocus();
  });
});

describe('Playground story: grid layout', () => {
  it('renders a named grid with rows of the chosen column count', () => {
    render(<Playground layout={KeynavLayout.Grid} columns={GRID_COLUMNS} />);
    const grid = screen.getByRole('grid', { name: gridLabel });
    const rows = within(grid).getAllByRole('row');
    expect(rows).toHaveLength(Math.ceil(items.length / GRID_COLUMNS));
    expect(within(rows[0]).getAllByRole('gridcell')).toHaveLength(GRID_COLUMNS);
    expect(
      within(grid)
        .getAllByRole('gridcell')
        .map((cell) => cell.textContent),
    ).toEqual(items.map((item) => item.label));
  });

  it('exposes one-based row and column indices on every cell', () => {
    render(<Playground layout={KeynavLayout.Grid} columns={GRID_COLUMNS} />);
    const cells = screen.getAllByRole('gridcell');
    expect(cells[0]).toHaveAttribute('aria-rowindex', '1');
    expect(cells[0]).toHaveAttribute('aria-colindex', '1');
    expect(cells[GRID_COLUMNS]).toHaveAttribute('aria-rowindex', '2');
    expect(cells[GRID_COLUMNS]).toHaveAttribute('aria-colindex', '1');
  });

  it('moves a full row with ArrowDown and one cell with ArrowRight', async () => {
    const user = userEvent.setup();
    render(<Playground layout={KeynavLayout.Grid} columns={GRID_COLUMNS} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(
      screen.getByRole('gridcell', { name: items[GRID_COLUMNS].label }),
    ).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(
      screen.getByRole('gridcell', { name: items[GRID_COLUMNS + 1].label }),
    ).toHaveFocus();
    expect(getReadout()).toHaveTextContent(items[GRID_COLUMNS + 1].id);
  });

  it('switches between list and grid without remounting the story', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Playground />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(getReadout()).toHaveTextContent(SECOND.id);

    rerender(<Playground layout={KeynavLayout.Grid} columns={GRID_COLUMNS} />);
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(getReadout()).toHaveTextContent(SECOND.id);
  });
});

describe('Playground story: controls and snippets', () => {
  it('lets the layout control pick only layouts the core supports', () => {
    const layout = Playground.argTypes.layout;
    expect(layout?.options).toEqual([
      KeynavLayout.Vertical,
      KeynavLayout.Horizontal,
      KeynavLayout.Grid,
    ]);
  });

  it('describes each control with text from content', () => {
    const { argTypes } = Playground;
    expect(argTypes.layout?.description).toBe(playgroundContent.controls.layout);
    expect(argTypes.wrap?.description).toBe(playgroundContent.controls.wrap);
    expect(argTypes.rtl?.description).toBe(playgroundContent.controls.rtl);
    expect(argTypes.columns?.description).toBe(playgroundContent.controls.columns);
  });

  it('exports only non-empty string snippets from example.ts', () => {
    const snippets = Object.values(examples);
    expect(snippets.length).toBeGreaterThan(0);
    for (const snippet of snippets) {
      expect(typeof snippet).toBe('string');
      expect(snippet.trim()).not.toBe('');
    }
  });
});
