import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { playgroundContent } from '@content/playground';
import { KeynavLayout, KeynavSelection, SelectionModel } from '@core/enums';
import { KeyboardKey } from '@keys/KeyboardKey';
import { composeStories } from '@storybook/react-vite';
import * as stories from './story/useKeynav.stories';
import * as examples from './story/example';

const { Playground, Masonry, Editing } = composeStories(stories);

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
} = playgroundContent;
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

  it('has masonry tiles with unique ids, labels and uneven positive heights', () => {
    expect(tiles.length).toBeGreaterThan(GRID_COLUMNS * 2);
    expect(new Set(tiles.map((tile) => tile.id)).size).toBe(tiles.length);
    for (const tile of tiles) {
      expect(tile.label.trim()).not.toBe('');
      expect(tile.height).toBeGreaterThan(0);
    }
    expect(new Set(tiles.map((tile) => tile.height)).size).toBeGreaterThan(2);
    expect(masonryLabel.trim()).not.toBe('');
  });

  it('describes every control from content', () => {
    expect(Object.keys(playgroundContent.controls).sort()).toEqual([
      'columns',
      'editing',
      'layout',
      'rtl',
      'selection',
      'selectionModel',
      'typeahead',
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

describe('Playground story: typeahead', () => {
  const SENT = items.find((item) => item.id === 'sent')!;
  const STARRED = items.find((item) => item.id === 'starred')!;

  it('moves to the next item that starts with the typed letter, and cycles on repeats', async () => {
    const user = userEvent.setup();
    render(<Playground />);
    await user.tab();
    await user.keyboard('s');
    expect(screen.getByRole('button', { name: SENT.label })).toHaveFocus();
    await user.keyboard('s');
    expect(screen.getByRole('button', { name: STARRED.label })).toHaveFocus();
  });

  it('does nothing when the typeahead control is off', async () => {
    const user = userEvent.setup();
    render(<Playground typeahead={false} />);
    await user.tab();
    await user.keyboard('s');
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

describe('Masonry story', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the spatial layout', () => {
    expect(Masonry.args.layout).toBe(KeynavLayout.Spatial);
  });

  it('renders a named toolbar with every tile label and height from content', () => {
    render(<Masonry />);
    const toolbar = screen.getByRole('toolbar', { name: masonryLabel });
    const buttons = within(toolbar).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(
      tiles.map((tile) => tile.label),
    );
    buttons.forEach((button, index) => {
      expect(button).toHaveStyle({ height: `${tiles[index].height}px` });
    });
  });

  it('puts exactly one tile in the tab order', () => {
    render(<Masonry />);
    const buttons = within(screen.getByRole('toolbar')).getAllByRole('button');
    expect(buttons.filter((button) => button.tabIndex === 0)).toEqual([buttons[0]]);
  });

  it('is navigable by keyboard: Tab in, arrows, End and Home', async () => {
    const user = userEvent.setup();
    render(<Masonry />);
    await user.tab();
    expect(screen.getByRole('button', { name: tiles[0].label })).toHaveFocus();

    // jsdom has no layout, so the story behaves as a vertical list until boxes exist.
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByRole('button', { name: tiles[1].label })).toHaveFocus();
    expect(getReadout()).toHaveTextContent(tiles[1].id);

    await user.keyboard(keyboard(KeyboardKey.End));
    expect(
      screen.getByRole('button', { name: tiles[tiles.length - 1].label }),
    ).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.Home));
    expect(screen.getByRole('button', { name: tiles[0].label })).toHaveFocus();
  });

  it('uses the Playground controls: the Playground story can switch to the masonry', () => {
    render(<Playground layout={KeynavLayout.Spatial} />);
    expect(screen.getByRole('toolbar', { name: masonryLabel })).toBeInTheDocument();
  });

  it('moves by position once the tiles have boxes, through the spatial entry', async () => {
    // Tiles in three columns of four, in document order down each column.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const index = tiles.findIndex((tile) => tile.label === this.textContent);
        if (index === -1) return DOMRect.fromRect();
        const column = Math.floor(index / 4);
        return DOMRect.fromRect({
          x: column * 110,
          y: (index % 4) * 60,
          width: 100,
          height: 50,
        });
      },
    );
    const user = userEvent.setup();
    render(<Masonry />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByRole('button', { name: tiles[4].label })).toHaveFocus();
  });

  it('reads right to left when rtl is on', () => {
    render(<Masonry rtl />);
    expect(screen.getByRole('toolbar')).toHaveAttribute('dir', 'rtl');
  });
});

describe('Playground story: controls and snippets', () => {
  it('lets the layout control pick only layouts the core supports', () => {
    const layout = Playground.argTypes.layout;
    expect(layout?.options).toEqual([
      KeynavLayout.Vertical,
      KeynavLayout.Horizontal,
      KeynavLayout.Grid,
      KeynavLayout.Spatial,
    ]);
  });

  it('describes each control with text from content', () => {
    const { argTypes } = Playground;
    expect(argTypes.layout?.description).toBe(playgroundContent.controls.layout);
    expect(argTypes.wrap?.description).toBe(playgroundContent.controls.wrap);
    expect(argTypes.rtl?.description).toBe(playgroundContent.controls.rtl);
    expect(argTypes.typeahead?.description).toBe(playgroundContent.controls.typeahead);
    expect(argTypes.columns?.description).toBe(playgroundContent.controls.columns);
    expect(argTypes.selection?.description).toBe(playgroundContent.controls.selection);
    expect(argTypes.selectionModel?.description).toBe(
      playgroundContent.controls.selectionModel,
    );
  });

  it('lets the selection model control pick replace or toggle, with replace as the default', () => {
    expect(Playground.argTypes.selectionModel?.options).toEqual([
      SelectionModel.Replace,
      SelectionModel.Toggle,
    ]);
    expect(Playground.args.selectionModel).toBe(SelectionModel.Replace);
  });

  it('lets the selection control pick none, single or multiple', () => {
    expect(Playground.argTypes.selection?.options).toEqual([
      KeynavSelection.None,
      KeynavSelection.Single,
      KeynavSelection.Multiple,
    ]);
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

describe('Playground story: selection', () => {
  function selectedLabels() {
    return screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute('aria-selected') === 'true')
      .map((option) => option.textContent);
  }

  it('has a selected readout with text from content', () => {
    expect(selectedReadout.label.trim()).not.toBe('');
    expect(selectedReadout.empty.trim()).not.toBe('');
  });

  it('keeps the toolbar and shows no selection readout by default', () => {
    render(<Playground />);
    expect(screen.getByRole('toolbar', { name: toolbarLabel })).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(1);
  });

  it('turns the list into a named listbox of options with aria-selected', () => {
    render(<Playground selection={KeynavSelection.Single} />);
    const listbox = screen.getByRole('listbox', { name: toolbarLabel });
    expect(listbox).not.toHaveAttribute('aria-multiselectable');
    const options = within(listbox).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(
      items.map((item) => item.label),
    );
    for (const option of options)
      expect(option).toHaveAttribute('aria-selected', 'false');
  });

  it('selects the focused item in single mode and shows it in the readout', async () => {
    const user = userEvent.setup();
    render(<Playground selection={KeynavSelection.Single} />);
    expect(screen.getAllByRole('status')[1]).toHaveTextContent(
      `${selectedReadout.label}: ${selectedReadout.empty}`,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(selectedLabels()).toEqual([SECOND.label]);
    const readouts = screen.getAllByRole('status');
    expect(readouts[1]).toHaveTextContent(`${selectedReadout.label}: ${SECOND.id}`);
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(selectedLabels()).toEqual([items[2].label]);
  });

  it('marks the listbox multiselectable in multiple mode', () => {
    render(<Playground selection={KeynavSelection.Multiple} />);
    expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
    expect(selectedLabels()).toEqual([]);
  });

  it('selects with the keys in multiple mode: arrows replace, Shift extends a range', async () => {
    const user = userEvent.setup();
    render(<Playground selection={KeynavSelection.Multiple} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(selectedLabels()).toEqual([SECOND.label]);
    await user.keyboard(`{Shift>}${keyboard(KeyboardKey.ArrowDown)}{/Shift}`);
    expect(selectedLabels()).toEqual([SECOND.label, items[2].label]);
    const readouts = screen.getAllByRole('status');
    expect(readouts[1]).toHaveTextContent(
      `${selectedReadout.label}: ${SECOND.id}, ${items[2].id}`,
    );
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(selectedLabels()).toEqual([items[3].label]);
  });

  it('puts aria-selected on grid cells', async () => {
    const user = userEvent.setup();
    render(
      <Playground
        layout={KeynavLayout.Grid}
        columns={GRID_COLUMNS}
        selection={KeynavSelection.Single}
      />,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByRole('gridcell', { name: SECOND.label })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('gridcell', { name: FIRST.label })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('turns the masonry into a named listbox of options', () => {
    render(<Masonry selection={KeynavSelection.Single} />);
    const listbox = screen.getByRole('listbox', { name: masonryLabel });
    expect(within(listbox).getAllByRole('option')).toHaveLength(tiles.length);
  });
});

describe('Playground story: toggle model and pointer', () => {
  const [, second, third] = items;

  function selectedLabels() {
    return screen
      .getAllByRole('option')
      .filter((option) => option.getAttribute('aria-selected') === 'true')
      .map((option) => option.textContent);
  }

  it('keeps focus and selection apart in the toggle model, in two readouts', async () => {
    const user = userEvent.setup();
    render(
      <Playground
        selection={KeynavSelection.Multiple}
        selectionModel={SelectionModel.Toggle}
      />,
    );
    await user.tab();
    await user.keyboard(
      `${keyboard(KeyboardKey.ArrowDown)} ${keyboard(KeyboardKey.ArrowDown)}`,
    );
    const [focused, selected] = screen.getAllByRole('status');
    expect(focused).toHaveTextContent(`${focusedReadout.label}: ${third.id}`);
    expect(selected).toHaveTextContent(`${selectedReadout.label}: ${second.id}`);
    expect(selectedLabels()).toEqual([second.label]);
    await user.keyboard(' ');
    expect(selectedLabels()).toEqual([second.label, third.label]);
  });

  it('replaces the selection when an arrow moves focus in the replace model', async () => {
    const user = userEvent.setup();
    render(<Playground selection={KeynavSelection.Multiple} />);
    await user.tab();
    await user.keyboard(
      `${keyboard(KeyboardKey.ArrowDown)}${keyboard(KeyboardKey.ArrowDown)}`,
    );
    expect(selectedLabels()).toEqual([third.label]);
  });

  it('selects and focuses an item on a click, and toggles it with Ctrl', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('navigator', { platform: 'Win32' });
    render(<Playground selection={KeynavSelection.Multiple} />);
    await user.click(screen.getByRole('option', { name: second.label }));
    expect(selectedLabels()).toEqual([second.label]);
    expect(screen.getByRole('option', { name: second.label })).toHaveFocus();
    await user.keyboard('{Control>}');
    await user.click(screen.getByRole('option', { name: third.label }));
    await user.keyboard('{/Control}');
    expect(selectedLabels()).toEqual([second.label, third.label]);
    const [focused, selected] = screen.getAllByRole('status');
    expect(focused).toHaveTextContent(`${focusedReadout.label}: ${third.id}`);
    expect(selected).toHaveTextContent(
      `${selectedReadout.label}: ${second.id}, ${third.id}`,
    );
    vi.unstubAllGlobals();
  });
});

describe('Playground story: item callbacks', () => {
  const getLog = () => screen.getByRole('log', { name: actionsLog.label });

  it('has an actions log with text from content for every callback', () => {
    expect(actionsLog.label.trim()).not.toBe('');
    expect(actionsLog.empty.trim()).not.toBe('');
    expect(Object.keys(actionsLog.labels).sort()).toEqual([
      'onActivate',
      'onMenu',
      'onRename',
    ]);
    for (const label of Object.values(actionsLog.labels))
      expect(label.trim()).not.toBe('');
  });

  it('shows the empty text until a callback is called', () => {
    render(<Playground />);
    expect(getLog()).toHaveTextContent(actionsLog.empty);
  });

  const ACTION_KEYS: { name: keyof typeof actionsLog.labels; keys: string }[] = [
    { name: 'onActivate', keys: '{Enter}' },
    { name: 'onActivate', keys: '{NumpadEnter}' },
    { name: 'onRename', keys: '{F2}' },
    { name: 'onMenu', keys: '{ContextMenu}' },
    { name: 'onMenu', keys: '{Shift>}{F10}{/Shift}' },
  ];

  it.each(ACTION_KEYS)(
    'logs $name for $keys with the focused id',
    async ({ name, keys }) => {
      const user = userEvent.setup();
      render(<Playground />);
      await user.tab();
      await user.keyboard(keyboard(KeyboardKey.ArrowDown));
      await user.keyboard(keys);
      expect(getLog()).toHaveTextContent(`${actionsLog.labels[name]}: ${SECOND.id}`);
    },
  );

  it('logs in the grid layout and with selection on, where Enter does not select', async () => {
    const user = userEvent.setup();
    render(
      <Playground
        layout={KeynavLayout.Grid}
        columns={GRID_COLUMNS}
        selection={KeynavSelection.Multiple}
      />,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    expect(getLog()).toHaveTextContent(`${actionsLog.labels.onActivate}: ${FIRST.id}`);
    expect(screen.getByRole('gridcell', { name: FIRST.label })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });
});

describe('Playground story: pause while editing', () => {
  const editedItem = items.find((item) => item.id === editField.itemId);
  const getField = () => screen.getByRole('textbox', { name: editField.label });
  const neighbor = items[items.indexOf(editedItem!) + 1];

  it('has an editable item that exists, with a label from content', () => {
    expect(editedItem).toBeDefined();
    expect(editField.label.trim()).not.toBe('');
    expect(playgroundContent.controls.editing.trim()).not.toBe('');
  });

  it('shows no field by default and with the editing control off', () => {
    render(<Playground />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('describes the editing control and defaults it to off', () => {
    expect(Playground.argTypes.editing?.description).toBe(
      playgroundContent.controls.editing,
    );
    expect(Playground.args.editing).toBe(false);
  });

  it('is the Editing story: one item holds a named text field', () => {
    render(<Editing />);
    const field = getField();
    expect(field).toHaveAttribute('type', 'text');
    expect(field.closest('[tabindex]')).toHaveTextContent(editedItem!.label);
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
  });

  it('keeps letters and arrows in the field, and the readout shows focus stays', async () => {
    const user = userEvent.setup();
    render(<Editing />);
    await user.tab();
    for (let step = 0; step < items.indexOf(editedItem!); step += 1) {
      await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    }
    await user.click(getField());
    await user.keyboard('abc{ArrowDown}{ArrowUp}{Home}');
    expect(getField()).toHaveValue('abc');
    expect(getField()).toHaveFocus();
    expect(getReadout()).toHaveTextContent(
      `${focusedReadout.label}: ${editField.itemId}`,
    );
  });

  it('moves focus with the arrows again once focus is back on the item', async () => {
    const user = userEvent.setup();
    render(<Editing />);
    await user.tab();
    for (let step = 0; step < items.indexOf(editedItem!); step += 1) {
      await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    }
    await user.click(getField());
    await user.keyboard('x{ArrowDown}');
    expect(getField()).toHaveFocus();
    const item = getField().closest<HTMLElement>('[tabindex]')!;
    item.focus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByRole('button', { name: neighbor.label })).toHaveFocus();
  });
});
