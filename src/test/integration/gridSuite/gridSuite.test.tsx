import { describe, expect, it } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import { KeynavSelection } from '@react';
import {
  chord,
  expectFocusAt,
  expectSelection,
  KeyModifier,
  press,
  readCollection,
  tab,
} from '../keyboardSession';
import { disableItems, renderGrid } from '../fixtures';
import type { GridProps } from '../Grid';
import { CELL_IDS, CELLS, COLUMNS, GRID_LABEL } from './constants';

const [C1, C2, C3, C4, C5, C6, C7, C8] = CELL_IDS;
const { ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Home, End, PageUp, PageDown } =
  KeyboardKey;
const { Control, Shift } = KeyModifier;

function setup(props: Partial<GridProps> = {}) {
  return renderGrid({ label: GRID_LABEL, items: CELLS, columns: COLUMNS, ...props });
}

/** Moves focus to the cell `rows` down and `columns` right of the first cell, with arrow keys. */
async function goTo(
  rendered: ReturnType<typeof setup>,
  rows: number,
  columns: number,
): Promise<void> {
  const { list, user } = rendered;
  await press(user, list, chord(Home, Control));
  for (let row = 0; row < rows; row += 1) await press(user, list, chord(ArrowDown));
  for (let column = 0; column < columns; column += 1) {
    await press(user, list, chord(ArrowRight));
  }
}

describe('grid: markup and tab stop', () => {
  it('has one tab stop, on the first cell, and Tab enters and leaves in one stop', async () => {
    const { list, enter, user, after } = setup();
    expect(readCollection(list).tabStopIds).toEqual([C1]);
    await enter();
    expectFocusAt(readCollection(list), C1);
    await tab(user, list);
    expect(after).toHaveFocus();
  });

  it('gives every cell its row and column index', () => {
    const { list } = setup();
    const cell = (id: string) => list.querySelector(`[data-item-id="${id}"]`);
    expect(cell(C1)).toHaveAttribute('aria-rowindex', '1');
    expect(cell(C1)).toHaveAttribute('aria-colindex', '1');
    expect(cell(C5)).toHaveAttribute('aria-rowindex', '2');
    expect(cell(C5)).toHaveAttribute('aria-colindex', '2');
    expect(cell(C8)).toHaveAttribute('aria-rowindex', '3');
    expect(cell(C8)).toHaveAttribute('aria-colindex', '2');
  });
});

describe('grid: arrows', () => {
  it('Right and Left move along the row and stop at its ends without wrap', async () => {
    const { list, enter, user } = setup();
    await enter();
    expectFocusAt(await press(user, list, chord(ArrowRight)), C2);
    expectFocusAt(await press(user, list, chord(ArrowRight)), C3);
    expectFocusAt(await press(user, list, chord(ArrowRight)), C3);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C2);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C1);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C1);
  });

  it('Down and Up stay in the column, and Down into the short last row ends on its last cell', async () => {
    const rendered = setup();
    const { list, enter, user } = rendered;
    await enter();
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowDown)), C5);
    expectFocusAt(await press(user, list, chord(ArrowDown)), C8);
    expectFocusAt(await press(user, list, chord(ArrowDown)), C8);
    expectFocusAt(await press(user, list, chord(ArrowUp)), C5);
    expectFocusAt(await press(user, list, chord(ArrowUp)), C2);
    expectFocusAt(await press(user, list, chord(ArrowUp)), C2);
  });

  it('Down from the third column goes to the last cell when the last row stops short of it', async () => {
    const rendered = setup();
    const { list, enter, user } = rendered;
    await enter();
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowDown));
    expectFocusAt(await press(user, list, chord(ArrowDown)), C8);
  });

  it('with wrap, Right and Left continue into the next and previous row, and stop at the ends', async () => {
    const { list, enter, user } = setup({ wrap: true });
    await enter();
    await press(user, list, chord(ArrowRight));
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowRight)), C4);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C3);
    await press(user, list, chord(End, Control));
    expectFocusAt(await press(user, list, chord(ArrowRight)), C8);
    await press(user, list, chord(Home, Control));
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C1);
  });
});

describe('grid: Home and End', () => {
  it('go to the first and last cell of the row', async () => {
    const rendered = setup();
    const { list, user } = rendered;
    await rendered.enter();
    await goTo(rendered, 1, 1);
    expectFocusAt(await press(user, list, chord(Home)), C4);
    expectFocusAt(await press(user, list, chord(End)), C6);
  });

  it('go to the last row as far as it reaches, and with Ctrl to the first and last cell of the grid', async () => {
    const rendered = setup();
    const { list, user } = rendered;
    await rendered.enter();
    await goTo(rendered, 2, 0);
    expectFocusAt(await press(user, list, chord(End)), C8);
    expectFocusAt(await press(user, list, chord(Home, Control)), C1);
    expectFocusAt(await press(user, list, chord(End, Control)), C8);
  });
});

describe('grid: Page Up and Page Down', () => {
  it('move one row in jsdom, where no row has a measured height, and stay in the column', async () => {
    const { list, enter, user } = setup();
    await enter();
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(PageDown)), C5);
    expectFocusAt(await press(user, list, chord(PageDown)), C8);
    expectFocusAt(await press(user, list, chord(PageDown)), C8);
    expectFocusAt(await press(user, list, chord(PageUp)), C5);
    expectFocusAt(await press(user, list, chord(PageUp)), C2);
    expectFocusAt(await press(user, list, chord(PageUp)), C2);
  });
});

describe('grid: disabled cells', () => {
  it('Up and Down keep looking along the column, and Left and Right along the row', async () => {
    const { list, enter, user } = setup({ items: disableItems(CELLS, [C5]) });
    await enter();
    await press(user, list, chord(ArrowRight));
    expectFocusAt(await press(user, list, chord(ArrowDown)), C8);
    expectFocusAt(await press(user, list, chord(ArrowUp)), C2);
    await press(user, list, chord(ArrowDown, Control));
    expect(readCollection(list).tabStopIds).not.toContain(C5);
    await press(user, list, chord(Home, Control));
    await press(user, list, chord(ArrowDown));
    expectFocusAt(await press(user, list, chord(ArrowRight)), C6);
    expectFocusAt(await press(user, list, chord(ArrowLeft)), C4);
  });

  it('puts the first tab stop on the first enabled cell', () => {
    const { list } = setup({ items: disableItems(CELLS, [C1, C2]) });
    expect(readCollection(list).tabStopIds).toEqual([C3]);
  });
});

describe('grid: selection', () => {
  it('Shift+Arrow selects the cells between the anchor and the new cell in id order, not a rectangle', async () => {
    const { list, enter, user } = setup({ selection: KeynavSelection.Multiple });
    await enter();
    await press(user, list, chord(ArrowRight));
    const range = await press(user, list, chord(ArrowDown, Shift));
    expectFocusAt(range, C5);
    expectSelection(range, [C2, C3, C4, C5]);
  });

  it('an arrow replaces the selection and Ctrl+Space toggles a cell', async () => {
    const { list, enter, user } = setup({ selection: KeynavSelection.Multiple });
    await enter();
    expectSelection(await press(user, list, chord(ArrowRight)), [C2]);
    await press(user, list, chord(ArrowDown, Control));
    expectSelection(await press(user, list, chord(' ', Control)), [C2, C5]);
    expectSelection(await press(user, list, chord(ArrowRight)), [C6]);
  });

  it('Ctrl+A selects every enabled cell', async () => {
    const { list, enter, user } = setup({
      selection: KeynavSelection.Multiple,
      items: disableItems(CELLS, [C7]),
    });
    await enter();
    const snapshot = await press(user, list, chord('a', Control));
    expectSelection(
      snapshot,
      CELL_IDS.filter((id) => id !== C7),
    );
  });
});
