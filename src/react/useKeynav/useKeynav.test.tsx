import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeyboardKey } from '@keys/KeyboardKey';
import {
  Direction,
  KeynavLayout,
  KeynavSelection,
  SelectionModel,
  SelectMode,
} from '@core/enums';
import { MASONRY } from '@core/layouts/spatial/pickNeighbor/pickNeighbor.fixtures';
import { getSpatialTargetId } from '@spatial';
import { createSelection } from '@core/selection';
import { createTypeahead } from '@core/typeahead';
import type { Typeahead } from '@core/typeahead';
import type { Keynav } from '@core/createKeynav';
import * as keynavModule from '@core/createKeynav';
import { useKeynav } from './useKeynav';
import type { UseKeynavOptions, UseKeynavResult } from './types';

const registrations = vi.hoisted(() => ({ active: new Map<string, number>() }));

vi.mock('@core/createKeynav', async (importOriginal) => {
  const original = await importOriginal<typeof import('@core/createKeynav')>();
  return {
    ...original,
    createKeynav: vi.fn((...args: Parameters<typeof original.createKeynav>): Keynav => {
      const keynav = original.createKeynav(...args);
      const register = keynav.register.bind(keynav);
      keynav.register = (id, element) => {
        registrations.active.set(id, (registrations.active.get(id) ?? 0) + 1);
        const unregister = register(id, element);
        let done = false;
        return () => {
          if (!done)
            registrations.active.set(id, (registrations.active.get(id) ?? 0) - 1);
          done = true;
          unregister();
        };
      };
      return keynav;
    }),
  };
});

const IDS = ['a', 'b', 'c'];
const GRID_IDS = ['1', '2', '3', '4', '5', '6', '7', '8'];

function keyboard(key: KeyboardKey) {
  return `{${key}}`;
}

let latest: UseKeynavResult;

function Collection(props: UseKeynavOptions) {
  const nav = useKeynav(props);
  latest = nav;
  return (
    <ul {...nav.containerProps} data-testid='container'>
      {props.ids.map((id) => (
        <li key={id} data-testid={id} {...nav.getItemProps(id)}>
          {id}
        </li>
      ))}
    </ul>
  );
}

function ControlledCollection({
  initial,
  onChange,
  ...props
}: Omit<UseKeynavOptions, 'focusedId'> & {
  initial: string | null;
  onChange?: (id: string | null) => void;
}) {
  const [focusedId, setFocusedId] = useState(initial);
  return (
    <Collection
      {...props}
      focusedId={focusedId}
      onFocusedIdChange={(id) => {
        onChange?.(id);
        setFocusedId(id);
      }}
    />
  );
}

function tabIndexes(ids: readonly string[]) {
  return ids.map((id) => screen.getByTestId(id).tabIndex);
}

beforeEach(() => {
  registrations.active.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('vertical list', () => {
  it('moves DOM focus with ArrowDown and keeps one item in the tab order', async () => {
    const user = userEvent.setup();
    render(<Collection ids={IDS} />);
    expect(tabIndexes(IDS)).toEqual([0, -1, -1]);

    await user.tab();
    expect(screen.getByTestId('a')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));

    expect(screen.getByTestId('b')).toHaveFocus();
    expect(tabIndexes(IDS)).toEqual([-1, 0, -1]);
    expect(screen.getByTestId('b')).toHaveAttribute('data-focused', '');
    expect(screen.getByTestId('a')).not.toHaveAttribute('data-focused');
    expect(latest.focusedId).toBe('b');
  });

  it('handles Up, Home and End', async () => {
    const user = userEvent.setup();
    render(<Collection ids={IDS} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.End));
    expect(screen.getByTestId('c')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowUp));
    expect(screen.getByTestId('b')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.Home));
    expect(screen.getByTestId('a')).toHaveFocus();
  });

  it('calls preventDefault only for handled keys', () => {
    render(<Collection ids={IDS} />);
    const container = screen.getByTestId('container');
    expect(fireEvent.keyDown(container, { key: KeyboardKey.ArrowDown })).toBe(false);
    expect(fireEvent.keyDown(container, { key: KeyboardKey.ArrowLeft })).toBe(true);
    expect(
      fireEvent.keyDown(container, { key: KeyboardKey.ArrowDown, altKey: true }),
    ).toBe(true);
  });

  it('moves a horizontal list with Left and Right', async () => {
    const user = userEvent.setup();
    render(<Collection ids={IDS} layout={KeynavLayout.Horizontal} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByTestId('b')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('b')).toHaveFocus();
  });

  it('gives no ARIA grid indices outside the grid layout', () => {
    render(<Collection ids={IDS} />);
    expect(screen.getByTestId('a')).not.toHaveAttribute('aria-rowindex');
    expect(screen.getByTestId('a')).not.toHaveAttribute('aria-colindex');
  });
});

describe('grid', () => {
  it('moves in two dimensions and sets 1-based ARIA indices', async () => {
    const user = userEvent.setup();
    render(<Collection ids={GRID_IDS} layout={KeynavLayout.Grid} columns={3} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('5')).toHaveFocus();
    await user.keyboard(`{Control>}${keyboard(KeyboardKey.End)}{/Control}`);
    expect(screen.getByTestId('8')).toHaveFocus();

    expect(screen.getByTestId('5')).toHaveAttribute('aria-rowindex', '2');
    expect(screen.getByTestId('5')).toHaveAttribute('aria-colindex', '2');
    expect(screen.getByTestId('8')).toHaveAttribute('aria-rowindex', '3');
    expect(screen.getByTestId('8')).toHaveAttribute('aria-colindex', '2');
  });

  it('infers the columns from the item boxes after mount', () => {
    const columns = 4;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const index = GRID_IDS.indexOf(this.textContent ?? '');
        const top = index === -1 ? 0 : Math.floor(index / columns) * 60;
        return DOMRect.fromRect({ x: 0, y: top, width: 100, height: 50 });
      },
    );
    render(<Collection ids={GRID_IDS} layout={KeynavLayout.Grid} />);
    expect(screen.getByTestId('6')).toHaveAttribute('aria-rowindex', '2');
    expect(screen.getByTestId('6')).toHaveAttribute('aria-colindex', '2');
  });
});

describe('spatial layout', () => {
  function stubMasonryBoxes() {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      function (this: HTMLElement) {
        const box = MASONRY.boxes[this.textContent ?? ''];
        return box
          ? DOMRect.fromRect({
              x: box.left,
              y: box.top,
              width: box.width,
              height: box.height,
            })
          : DOMRect.fromRect();
      },
    );
  }

  it('moves to the item pickNeighbor picks from the masonry boxes', async () => {
    stubMasonryBoxes();
    const user = userEvent.setup();
    render(
      <Collection
        ids={MASONRY.ids}
        layout={KeynavLayout.Spatial}
        spatialHandler={getSpatialTargetId}
      />,
    );
    await user.tab();
    expect(screen.getByTestId('A1')).toHaveFocus();

    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByTestId(MASONRY.results[Direction.Right].A1 ?? '')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(latest.focusedId).toBe(
      MASONRY.results[Direction.Down][MASONRY.results[Direction.Right].A1 ?? ''],
    );
  });

  it('wraps within the band, and Home and End follow document order', async () => {
    stubMasonryBoxes();
    const user = userEvent.setup();
    render(
      <Collection
        ids={MASONRY.ids}
        layout={KeynavLayout.Spatial}
        spatialHandler={getSpatialTargetId}
        wrap
      />,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowLeft));
    expect(screen.getByTestId('C1')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByTestId('A1')).toHaveFocus();

    await user.keyboard(keyboard(KeyboardKey.End));
    expect(screen.getByTestId(MASONRY.ids[MASONRY.ids.length - 1])).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.Home));
    expect(screen.getByTestId(MASONRY.ids[0])).toHaveFocus();
  });

  it('behaves like a vertical list before the items have a layout', async () => {
    const user = userEvent.setup();
    render(
      <Collection
        ids={MASONRY.ids}
        layout={KeynavLayout.Spatial}
        spatialHandler={getSpatialTargetId}
      />,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId(MASONRY.ids[1])).toHaveFocus();
  });

  it('passes disabledIds and rtl to the core', async () => {
    stubMasonryBoxes();
    const user = userEvent.setup();
    render(
      <Collection
        ids={MASONRY.ids}
        layout={KeynavLayout.Spatial}
        spatialHandler={getSpatialTargetId}
        disabledIds={['B1']}
        rtl
      />,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowLeft));
    expect(screen.getByTestId('B2')).toHaveFocus();
  });

  it('stays a vertical list without a spatial handler, even with boxes', async () => {
    stubMasonryBoxes();
    const user = userEvent.setup();
    render(<Collection ids={MASONRY.ids} layout={KeynavLayout.Spatial} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowRight));
    expect(screen.getByTestId(MASONRY.ids[0])).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId(MASONRY.ids[1])).toHaveFocus();
  });
});

describe('uncontrolled focus', () => {
  it('starts at defaultFocusedId without moving DOM focus', () => {
    render(<Collection ids={IDS} defaultFocusedId='b' />);
    expect(tabIndexes(IDS)).toEqual([-1, 0, -1]);
    expect(latest.focusedId).toBe('b');
    expect(document.body).toHaveFocus();
  });

  it('reports each move to onFocusedIdChange', async () => {
    const user = userEvent.setup();
    const onFocusedIdChange = vi.fn();
    render(<Collection ids={IDS} onFocusedIdChange={onFocusedIdChange} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(onFocusedIdChange.mock.calls).toEqual([['b'], ['c']]);
  });

  it('does not report the initial default', () => {
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={IDS}
        defaultFocusedId='b'
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    expect(onFocusedIdChange).not.toHaveBeenCalled();
  });

  it('ignores a later defaultFocusedId', () => {
    const { rerender } = render(<Collection ids={IDS} defaultFocusedId='b' />);
    rerender(<Collection ids={IDS} defaultFocusedId='c' />);
    expect(latest.focusedId).toBe('b');
  });

  it('moves focus with setFocusedId', () => {
    const onFocusedIdChange = vi.fn();
    render(<Collection ids={IDS} onFocusedIdChange={onFocusedIdChange} />);
    act(() => latest.setFocusedId('c'));
    expect(screen.getByTestId('c')).toHaveFocus();
    expect(tabIndexes(IDS)).toEqual([-1, -1, 0]);
    expect(onFocusedIdChange).toHaveBeenCalledWith('c');
  });
});

describe('controlled focus', () => {
  it('does not move until the parent updates focusedId', async () => {
    const user = userEvent.setup();
    const onFocusedIdChange = vi.fn();
    render(
      <Collection ids={IDS} focusedId='a' onFocusedIdChange={onFocusedIdChange} />,
    );
    act(() => screen.getByTestId('a').focus());

    await user.keyboard(keyboard(KeyboardKey.ArrowDown));

    expect(onFocusedIdChange).toHaveBeenCalledWith('b');
    expect(screen.getByTestId('a')).toHaveFocus();
    expect(tabIndexes(IDS)).toEqual([0, -1, -1]);
    expect(latest.focusedId).toBe('a');
  });

  it('still calls preventDefault for a handled key', () => {
    render(<Collection ids={IDS} focusedId='a' onFocusedIdChange={() => {}} />);
    const container = screen.getByTestId('container');
    expect(fireEvent.keyDown(container, { key: KeyboardKey.ArrowDown })).toBe(false);
    expect(fireEvent.keyDown(container, { key: KeyboardKey.ArrowUp })).toBe(true);
  });

  it('moves DOM focus once the parent updates focusedId', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ControlledCollection ids={IDS} initial='a' onChange={onChange} />);
    act(() => screen.getByTestId('a').focus());

    await user.keyboard(keyboard(KeyboardKey.ArrowDown));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('b')).toHaveFocus();
    expect(tabIndexes(IDS)).toEqual([-1, 0, -1]);
  });

  it('follows a focusedId set by the parent', () => {
    const { rerender } = render(<Collection ids={IDS} focusedId='a' />);
    rerender(<Collection ids={IDS} focusedId='c' />);
    expect(tabIndexes(IDS)).toEqual([-1, -1, 0]);
    expect(latest.focusedId).toBe('c');
    rerender(<Collection ids={IDS} focusedId={null} />);
    expect(latest.focusedId).toBeNull();
    expect(tabIndexes(IDS)).toEqual([0, -1, -1]);
  });

  it('asks the parent through setFocusedId instead of moving', () => {
    const onFocusedIdChange = vi.fn();
    render(
      <Collection ids={IDS} focusedId='a' onFocusedIdChange={onFocusedIdChange} />,
    );
    act(() => latest.setFocusedId('c'));
    expect(onFocusedIdChange).toHaveBeenCalledWith('c');
    expect(latest.focusedId).toBe('a');
  });

  it('does not echo the controlled value back to onFocusedIdChange', () => {
    const onFocusedIdChange = vi.fn();
    const { rerender } = render(
      <Collection ids={IDS} focusedId='a' onFocusedIdChange={onFocusedIdChange} />,
    );
    rerender(
      <Collection ids={IDS} focusedId='b' onFocusedIdChange={onFocusedIdChange} />,
    );
    expect(onFocusedIdChange).not.toHaveBeenCalled();
  });
});

describe('Strict Mode', () => {
  it('keeps exactly one registration per item after mount', async () => {
    const user = userEvent.setup();
    render(
      <StrictMode>
        <Collection ids={IDS} />
      </StrictMode>,
    );
    expect(Object.fromEntries(registrations.active)).toEqual({ a: 1, b: 1, c: 1 });

    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('b')).toHaveFocus();
    expect(Object.fromEntries(registrations.active)).toEqual({ a: 1, b: 1, c: 1 });
  });

  it('keeps the controlled flow working', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <StrictMode>
        <ControlledCollection ids={IDS} initial='a' onChange={onChange} />
      </StrictMode>,
    );
    act(() => screen.getByTestId('a').focus());
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('b')).toHaveFocus();
  });
});

describe('ids changes', () => {
  it('moves focus state to the nearest item when the focused id is removed', () => {
    const onFocusedIdChange = vi.fn();
    const { rerender } = render(
      <Collection
        ids={IDS}
        defaultFocusedId='b'
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    rerender(<Collection ids={['a', 'c']} onFocusedIdChange={onFocusedIdChange} />);
    expect(latest.focusedId).toBe('c');
    expect(tabIndexes(['a', 'c'])).toEqual([-1, 0]);
    expect(onFocusedIdChange).toHaveBeenCalledWith('c');
  });

  it('keeps the focused item when items are added or reordered', () => {
    const { rerender } = render(<Collection ids={IDS} defaultFocusedId='b' />);
    rerender(<Collection ids={['x', ...IDS]} />);
    expect(latest.focusedId).toBe('b');
    rerender(<Collection ids={['c', 'b', 'x', 'a']} />);
    expect(latest.focusedId).toBe('b');
    expect(tabIndexes(['c', 'b', 'x', 'a'])).toEqual([-1, 0, -1, -1]);
  });

  it('moves the tab stop to the new first item when nothing is focused', () => {
    const { rerender } = render(<Collection ids={IDS} />);
    rerender(<Collection ids={['b', 'c']} />);
    expect(tabIndexes(['b', 'c'])).toEqual([0, -1]);
  });

  it('navigates the new order', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Collection ids={IDS} />);
    rerender(<Collection ids={['c', 'a', 'b']} />);
    await user.tab();
    expect(screen.getByTestId('c')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('a')).toHaveFocus();
  });

  it('asks a controlled parent to follow when its focused id is removed', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ControlledCollection ids={IDS} initial='c' onChange={onChange} />,
    );
    rerender(<ControlledCollection ids={['a', 'b']} initial='c' onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith('b');
    expect(latest.focusedId).toBe('b');
    expect(tabIndexes(['a', 'b'])).toEqual([-1, 0]);
  });

  it('skips items disabled later', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Collection ids={IDS} />);
    rerender(<Collection ids={IDS} disabledIds={['b']} />);
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('c')).toHaveFocus();
  });

  it('applies other option changes such as wrap', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Collection ids={IDS} defaultFocusedId='c' />);
    rerender(<Collection ids={IDS} wrap />);
    await user.tab();
    expect(screen.getByTestId('c')).toHaveFocus();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(screen.getByTestId('a')).toHaveFocus();
  });
  it('resets an option that is no longer passed', () => {
    const { rerender } = render(<Collection ids={IDS} defaultFocusedId='c' wrap />);
    rerender(<Collection ids={IDS} />);
    const container = screen.getByTestId('container');
    expect(fireEvent.keyDown(container, { key: KeyboardKey.ArrowDown })).toBe(true);
    expect(latest.focusedId).toBe('c');
  });
});

describe('typeahead', () => {
  const FRUIT = ['apple', 'banana', 'blueberry', 'cherry'];

  it('is on by default, without passing a typeaheadHandler', async () => {
    const user = userEvent.setup();
    render(<Collection ids={FRUIT} />);
    await user.tab();
    await user.keyboard('b');
    expect(screen.getByTestId('banana')).toHaveFocus();
    await user.keyboard('l');
    expect(screen.getByTestId('blueberry')).toHaveFocus();
  });

  it('passes createTypeahead to the controller as the typeaheadHandler', () => {
    const createKeynav = vi.mocked(keynavModule.createKeynav);
    createKeynav.mockClear();
    render(<Collection ids={FRUIT} />);
    expect(createKeynav).toHaveBeenCalledTimes(1);
    expect(createKeynav.mock.calls[0][0].typeaheadHandler).toBe(createTypeahead);
  });

  it('is off with typeahead false', async () => {
    const user = userEvent.setup();
    render(<Collection ids={FRUIT} typeahead={false} />);
    await user.tab();
    await user.keyboard('b');
    expect(screen.getByTestId('apple')).toHaveFocus();
  });

  it('uses the timeout from the typeahead option', () => {
    vi.useFakeTimers();
    try {
      render(<Collection ids={FRUIT} typeahead={{ timeoutMs: 1000 }} />);
      const container = screen.getByTestId('container');
      fireEvent.keyDown(container, { key: 'b' });
      vi.advanceTimersByTime(900);
      fireEvent.keyDown(container, { key: 'l' });
      expect(screen.getByTestId('blueberry')).toHaveFocus();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reads item names from getItemText', async () => {
    const user = userEvent.setup();
    render(
      <Collection
        ids={FRUIT}
        getItemText={(id) => (id === 'cherry' ? 'Zucchini' : id)}
      />,
    );
    await user.tab();
    await user.keyboard('z');
    expect(screen.getByTestId('cherry')).toHaveFocus();
  });

  it('lets a typeaheadHandler of your own replace the default', async () => {
    const user = userEvent.setup();
    const instance: Typeahead = {
      getTargetId: vi.fn(() => 'cherry'),
      reset: vi.fn(),
      destroy: vi.fn(),
    };
    render(<Collection ids={FRUIT} typeaheadHandler={() => instance} />);
    await user.tab();
    await user.keyboard('b');
    expect(screen.getByTestId('cherry')).toHaveFocus();
    expect(instance.getTargetId).toHaveBeenCalledTimes(1);
  });

  it('asks for the move in controlled mode and types once per key press', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ControlledCollection ids={FRUIT} initial='apple' onChange={onChange} />);
    await user.tab();
    await user.keyboard('b');
    expect(onChange).toHaveBeenLastCalledWith('banana');
    await user.keyboard('l');
    expect(onChange).toHaveBeenLastCalledWith('blueberry');
    expect(screen.getByTestId('blueberry')).toHaveFocus();
  });
});

describe('props', () => {
  it('returns stable ref callbacks across renders', () => {
    const { rerender } = render(<Collection ids={IDS} />);
    const containerRef = latest.containerProps.ref;
    const itemRef = latest.getItemProps('a').ref;
    rerender(<Collection ids={[...IDS]} />);
    expect(latest.containerProps.ref).toBe(containerRef);
    expect(latest.getItemProps('a').ref).toBe(itemRef);
    expect(latest.getItemProps('b').ref).not.toBe(itemRef);
  });

  it('unregisters every item on unmount', () => {
    const { unmount } = render(<Collection ids={IDS} />);
    unmount();
    expect(Object.fromEntries(registrations.active)).toEqual({ a: 0, b: 0, c: 0 });
  });

  it('unregisters an item that leaves the list', () => {
    const { rerender } = render(<Collection ids={IDS} />);
    rerender(<Collection ids={['a', 'c']} />);
    expect(Object.fromEntries(registrations.active)).toEqual({ a: 1, b: 0, c: 1 });
  });
});

describe('selection', () => {
  const selected = () =>
    IDS.map((id) => screen.getByTestId(id).getAttribute('aria-selected'));

  it('leaves out aria-selected when selection is not set or none', () => {
    const { rerender } = render(<Collection ids={IDS} />);
    expect(selected()).toEqual([null, null, null]);
    rerender(<Collection ids={IDS} selection={KeynavSelection.None} />);
    expect(selected()).toEqual([null, null, null]);
  });

  it('sets aria-selected to true or false on every item when selection is on', () => {
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['b']}
      />,
    );
    expect(selected()).toEqual(['false', 'true', 'false']);
    expect(latest.selectedIds).toEqual(['b']);
  });

  it('renders again and updates aria-selected when select, selectAll and clearSelection run', () => {
    render(<Collection ids={IDS} selection={KeynavSelection.Multiple} />);
    act(() => latest.select('a', SelectMode.Replace));
    act(() => latest.select('c', SelectMode.Range));
    expect(selected()).toEqual(['true', 'true', 'true']);
    expect(latest.selectedIds).toEqual(['a', 'b', 'c']);
    act(() => latest.clearSelection());
    expect(selected()).toEqual(['false', 'false', 'false']);
    act(() => latest.selectAll());
    expect(latest.selectedIds).toEqual(['a', 'b', 'c']);
  });

  it('keeps the same selectedIds array between renders until it changes', () => {
    const { rerender } = render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['a']}
      />,
    );
    const first = latest.selectedIds;
    rerender(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['a']}
      />,
    );
    expect(latest.selectedIds).toBe(first);
  });

  it('selects the focused item in single mode as focus moves', async () => {
    const user = userEvent.setup();
    const onSelectedIdsChange = vi.fn();
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Single}
        onSelectedIdsChange={onSelectedIdsChange}
      />,
    );
    await user.tab();
    await user.keyboard(keyboard(KeyboardKey.ArrowDown));
    expect(selected()).toEqual(['false', 'true', 'false']);
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['b']);
  });

  it('does not call onFocusedIdChange when only the selection changes', () => {
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    act(() => latest.select('b'));
    act(() => latest.selectAll());
    expect(onFocusedIdChange).not.toHaveBeenCalled();
  });

  it('does not call onFocusedIdChange when only the selection changes with focus controlled', () => {
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={IDS}
        focusedId='a'
        selection={KeynavSelection.Multiple}
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    act(() => latest.select('b'));
    expect(onFocusedIdChange).not.toHaveBeenCalled();
  });

  it('still reports a focus move that also selects', () => {
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Single}
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    act(() => latest.setFocusedId('c'));
    expect(onFocusedIdChange).toHaveBeenCalledExactlyOnceWith('c');
    expect(latest.selectedIds).toEqual(['c']);
  });

  it('follows a controlled selectedIds and asks the parent through onSelectedIdsChange', () => {
    function Parent() {
      const [ids, setIds] = useState<readonly string[]>(['a']);
      return (
        <Collection
          ids={IDS}
          selection={KeynavSelection.Multiple}
          selectedIds={ids}
          onSelectedIdsChange={(next) => setIds(next.filter((id) => id !== 'c'))}
        />
      );
    }
    render(<Parent />);
    expect(selected()).toEqual(['true', 'false', 'false']);
    act(() => latest.select('b', SelectMode.Toggle));
    expect(selected()).toEqual(['true', 'true', 'false']);
    act(() => latest.select('c', SelectMode.Toggle));
    expect(selected()).toEqual(['true', 'true', 'false']);
  });

  it('shows a controlled selectedIds the parent changes', () => {
    const { rerender } = render(
      <Collection ids={IDS} selection={KeynavSelection.Multiple} selectedIds={['a']} />,
    );
    rerender(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        selectedIds={['b', 'c']}
      />,
    );
    expect(selected()).toEqual(['false', 'true', 'true']);
  });

  it('drops selected ids that leave ids and reports them', () => {
    const onSelectedIdsChange = vi.fn();
    const { rerender } = render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['a', 'c']}
        onSelectedIdsChange={onSelectedIdsChange}
      />,
    );
    rerender(
      <Collection
        ids={['a', 'b']}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['a', 'c']}
        onSelectedIdsChange={onSelectedIdsChange}
      />,
    );
    expect(latest.selectedIds).toEqual(['a']);
    expect(onSelectedIdsChange).toHaveBeenCalledExactlyOnceWith(['a']);
  });

  it('selects the defaultFocusedId item in single mode, over defaultSelectedIds', () => {
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Single}
        defaultFocusedId='c'
        defaultSelectedIds={['a']}
      />,
    );
    expect(selected()).toEqual(['false', 'false', 'true']);
  });

  it('passes createSelection to the controller as the selectionHandler', () => {
    const createKeynav = vi.mocked(keynavModule.createKeynav);
    createKeynav.mockClear();
    render(<Collection ids={IDS} selection={KeynavSelection.Single} />);
    expect(createKeynav).toHaveBeenCalledTimes(1);
    expect(createKeynav.mock.calls[0][0].selectionHandler).toBe(createSelection);
  });

  it('lets a selectionHandler of your own replace the default', () => {
    const selectionHandler = vi.fn(createSelection);
    render(
      <Collection
        ids={IDS}
        selection={KeynavSelection.Multiple}
        defaultSelectedIds={['b']}
        selectionHandler={selectionHandler}
      />,
    );
    expect(selectionHandler).toHaveBeenCalledExactlyOnceWith(['b']);
    expect(latest.selectedIds).toEqual(['b']);
  });

  it('keeps selection working under Strict Mode', () => {
    render(
      <StrictMode>
        <Collection ids={IDS} selection={KeynavSelection.Multiple} />
      </StrictMode>,
    );
    act(() => latest.select('b'));
    expect(selected()).toEqual(['false', 'true', 'false']);
  });
});

describe('selection keys', () => {
  const PLATFORMS = [
    { name: 'macOS', platform: 'MacIntel', command: 'Meta' },
    { name: 'Windows', platform: 'Win32', command: 'Control' },
  ];
  const LIST = ['a', 'b', 'c', 'd', 'e'];

  const selected = (ids: readonly string[]) =>
    ids.filter((id) => screen.getByTestId(id).getAttribute('aria-selected') === 'true');

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe.each(PLATFORMS)('on $name', ({ platform, command }) => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform });
    });

    it('walks Shift+Down twice, the command key with Down, then the command key with Space', async () => {
      const user = userEvent.setup();
      render(
        <Collection
          ids={LIST}
          selection={KeynavSelection.Multiple}
          defaultSelectedIds={['a']}
        />,
      );
      await user.tab();
      await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
      expect(selected(LIST)).toEqual(['a', 'b', 'c']);
      await user.keyboard(`{${command}>}{ArrowDown}{/${command}}`);
      expect(screen.getByTestId('d')).toHaveFocus();
      expect(selected(LIST)).toEqual(['a', 'b', 'c']);
      await user.keyboard(`{${command}>} {/${command}}`);
      expect(selected(LIST)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('replaces the selection with the focused item on a plain move after a range', async () => {
      const user = userEvent.setup();
      const onSelectedIdsChange = vi.fn();
      render(
        <Collection
          ids={LIST}
          selection={KeynavSelection.Multiple}
          onSelectedIdsChange={onSelectedIdsChange}
        />,
      );
      await user.tab();
      await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}{ArrowDown}');
      expect(selected(LIST)).toEqual(['d']);
      expect(onSelectedIdsChange).toHaveBeenLastCalledWith(['d']);
    });

    it('selects every enabled item with the command key and A, without moving focus', async () => {
      const user = userEvent.setup();
      render(
        <Collection
          ids={LIST}
          disabledIds={['b']}
          selection={KeynavSelection.Multiple}
        />,
      );
      await user.tab();
      await user.keyboard(`{${command}>}a{/${command}}`);
      expect(selected(LIST)).toEqual(['a', 'c', 'd', 'e']);
      expect(screen.getByTestId('a')).toHaveFocus();
    });

    it('toggles with Shift+Space', async () => {
      const user = userEvent.setup();
      render(<Collection ids={LIST} selection={KeynavSelection.Multiple} />);
      await user.tab();
      await user.keyboard('{Shift>} {/Shift}');
      expect(selected(LIST)).toEqual(['a']);
      await user.keyboard('{Shift>} {/Shift}');
      expect(selected(LIST)).toEqual([]);
    });

    it('selects the range in id order with Shift+Down in a grid', async () => {
      const user = userEvent.setup();
      render(
        <Collection
          ids={GRID_IDS}
          layout={KeynavLayout.Grid}
          columns={3}
          selection={KeynavSelection.Multiple}
          defaultSelectedIds={['2']}
        />,
      );
      await user.tab();
      await user.keyboard(keyboard(KeyboardKey.ArrowRight));
      await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
      expect(screen.getByTestId('5')).toHaveFocus();
      expect(selected(GRID_IDS)).toEqual(['2', '3', '4', '5']);
    });

    it('selects the range in id order with Shift+Right in the spatial layout', async () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
        function (this: HTMLElement) {
          const box = MASONRY.boxes[this.textContent ?? ''];
          return box
            ? DOMRect.fromRect({
                x: box.left,
                y: box.top,
                width: box.width,
                height: box.height,
              })
            : DOMRect.fromRect();
        },
      );
      const user = userEvent.setup();
      render(
        <Collection
          ids={MASONRY.ids}
          layout={KeynavLayout.Spatial}
          spatialHandler={getSpatialTargetId}
          selection={KeynavSelection.Multiple}
          defaultSelectedIds={[MASONRY.ids[0]]}
        />,
      );
      await user.tab();
      await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
      const target = MASONRY.results[Direction.Right][MASONRY.ids[0]] ?? '';
      expect(screen.getByTestId(target)).toHaveFocus();
      expect(selected(MASONRY.ids)).toEqual(
        MASONRY.ids.slice(0, MASONRY.ids.indexOf(target) + 1),
      );
    });

    it('works when the parent owns focus: the selection keys apply and focus follows the parent', async () => {
      const user = userEvent.setup();
      const onChange = vi.fn();
      render(
        <ControlledCollection
          ids={LIST}
          initial='a'
          onChange={onChange}
          selection={KeynavSelection.Multiple}
          defaultSelectedIds={['a']}
        />,
      );
      await user.tab();
      await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}');
      expect(selected(LIST)).toEqual(['a', 'b', 'c']);
      expect(onChange).toHaveBeenLastCalledWith('c');
      await user.keyboard(`{${command}>}a{/${command}}`);
      expect(selected(LIST)).toEqual(LIST);
      await user.keyboard('{Shift>} {/Shift}');
      expect(selected(LIST)).toEqual(['a', 'b', 'd', 'e']);
    });
  });

  it('leaves single selection to selection following focus', async () => {
    const user = userEvent.setup();
    render(<Collection ids={LIST} selection={KeynavSelection.Single} />);
    await user.tab();
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}');
    expect(selected(LIST)).toEqual(['b']);
  });

  it('does not select with plain arrows in the toggle model', async () => {
    const user = userEvent.setup();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        selectionModel={SelectionModel.Toggle}
      />,
    );
    await user.tab();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(selected(LIST)).toEqual([]);
    expect(screen.getByTestId('c')).toHaveFocus();
  });

  it('toggles with Space and extends a range with Shift in the toggle model', async () => {
    const user = userEvent.setup();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        selectionModel={SelectionModel.Toggle}
      />,
    );
    await user.tab();
    await user.keyboard('{ArrowDown} ');
    expect(selected(LIST)).toEqual(['b']);
    await user.keyboard('{ArrowDown}{ArrowDown} ');
    expect(selected(LIST)).toEqual(['b', 'd']);
    await user.keyboard('{ArrowDown}{Shift>}{ArrowUp}{ArrowUp}{/Shift}');
    expect(selected(LIST)).toEqual(['c', 'd']);
    expect(screen.getByTestId('c')).toHaveFocus();
  });
});

describe('pointer selection', () => {
  const PLATFORMS = [
    { name: 'macOS', platform: 'MacIntel', command: 'Meta' },
    { name: 'Windows', platform: 'Win32', command: 'Control' },
  ];
  const LIST = ['a', 'b', 'c', 'd', 'e'];

  const selected = (ids: readonly string[]) =>
    ids.filter((id) => screen.getByTestId(id).getAttribute('aria-selected') === 'true');

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(PLATFORMS)('on $name', ({ platform, command }) => {
    beforeEach(() => {
      vi.stubGlobal('navigator', { platform });
    });

    it.each([SelectionModel.Replace, SelectionModel.Toggle])(
      'selects only the clicked item and focuses it on a plain click (%s model)',
      async (selectionModel) => {
        const user = userEvent.setup();
        render(
          <Collection
            ids={LIST}
            selection={KeynavSelection.Multiple}
            selectionModel={selectionModel}
            defaultSelectedIds={['a', 'b']}
          />,
        );
        await user.click(screen.getByTestId('d'));
        expect(selected(LIST)).toEqual(['d']);
        expect(screen.getByTestId('d')).toHaveFocus();
        expect(screen.getByTestId('d')).toHaveAttribute('data-focused');
        expect(screen.getByTestId('d')).toHaveAttribute('tabindex', '0');
      },
    );

    it('toggles the clicked item and focuses it on a click with the command key', async () => {
      const user = userEvent.setup();
      render(
        <Collection
          ids={LIST}
          selection={KeynavSelection.Multiple}
          defaultSelectedIds={['a']}
        />,
      );
      await user.keyboard(`{${command}>}`);
      await user.click(screen.getByTestId('c'));
      expect(selected(LIST)).toEqual(['a', 'c']);
      expect(screen.getByTestId('c')).toHaveFocus();
      await user.click(screen.getByTestId('a'));
      expect(selected(LIST)).toEqual(['c']);
      await user.keyboard(`{/${command}}`);
    });

    it('selects the range from the anchor to the clicked item on a Shift click', async () => {
      const user = userEvent.setup();
      render(<Collection ids={LIST} selection={KeynavSelection.Multiple} />);
      await user.click(screen.getByTestId('b'));
      await user.keyboard('{Shift>}');
      await user.click(screen.getByTestId('d'));
      expect(selected(LIST)).toEqual(['b', 'c', 'd']);
      expect(screen.getByTestId('d')).toHaveFocus();
      await user.click(screen.getByTestId('a'));
      expect(selected(LIST)).toEqual(['a', 'b']);
      await user.keyboard('{/Shift}');
    });

    it('keeps the anchor across command clicks, so Shift extends from the last toggled item', async () => {
      const user = userEvent.setup();
      render(<Collection ids={LIST} selection={KeynavSelection.Multiple} />);
      await user.click(screen.getByTestId('a'));
      await user.keyboard(`{${command}>}`);
      await user.click(screen.getByTestId('c'));
      await user.keyboard(`{/${command}}{Shift>}`);
      await user.click(screen.getByTestId('e'));
      await user.keyboard('{/Shift}');
      expect(selected(LIST)).toEqual(['c', 'd', 'e']);
    });
  });

  it('keeps one item selected in single selection, whatever the modifier', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    const user = userEvent.setup();
    render(<Collection ids={LIST} selection={KeynavSelection.Single} />);
    await user.click(screen.getByTestId('b'));
    await user.click(screen.getByTestId('d'));
    expect(selected(LIST)).toEqual(['d']);
    expect(screen.getByTestId('d')).toHaveFocus();
  });

  it('lets a command click clear the one selected item in single selection', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    const user = userEvent.setup();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Single}
        selectionFollowsFocus={false}
      />,
    );
    await user.click(screen.getByTestId('b'));
    await user.keyboard('{Control>}');
    await user.click(screen.getByTestId('b'));
    await user.keyboard('{/Control}');
    expect(selected(LIST)).toEqual([]);
    expect(screen.getByTestId('b')).toHaveFocus();
  });

  it('selects before it focuses, so selection following focus keeps the clicked item selected', async () => {
    vi.stubGlobal('navigator', { platform: 'Win32' });
    const user = userEvent.setup();
    render(<Collection ids={LIST} selection={KeynavSelection.Single} />);
    await user.click(screen.getByTestId('b'));
    await user.keyboard('{Control>}');
    await user.click(screen.getByTestId('c'));
    await user.keyboard('{/Control}');
    expect(selected(LIST)).toEqual(['c']);
    // Selection following focus re-selects the focused item, so single selection cannot be
    // cleared by a command click until `selectionFollowsFocus` is turned off.
    await user.keyboard('{Control>}');
    await user.click(screen.getByTestId('c'));
    await user.keyboard('{/Control}');
    expect(selected(LIST)).toEqual(['c']);
  });

  it('reports a click once through onSelectedIdsChange and onFocusedIdChange', async () => {
    const user = userEvent.setup();
    const onSelectedIdsChange = vi.fn();
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        onSelectedIdsChange={onSelectedIdsChange}
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    await user.click(screen.getByTestId('c'));
    expect(onSelectedIdsChange.mock.calls).toEqual([[['c']]]);
    expect(onFocusedIdChange.mock.calls).toEqual([['c']]);
  });

  it('only calls the callbacks with controlled selection and focus', async () => {
    const user = userEvent.setup();
    const onSelectedIdsChange = vi.fn();
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        selectedIds={['a']}
        onSelectedIdsChange={onSelectedIdsChange}
        focusedId='a'
        onFocusedIdChange={onFocusedIdChange}
      />,
    );
    await user.click(screen.getByTestId('c'));
    expect(onSelectedIdsChange).toHaveBeenCalledWith(['c']);
    expect(onFocusedIdChange).toHaveBeenCalledWith('c');
    expect(selected(LIST)).toEqual(['a']);
    expect(screen.getByTestId('a')).toHaveAttribute('data-focused');
  });

  it('does not select a disabled item', async () => {
    const user = userEvent.setup();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        disabledIds={['c']}
        defaultSelectedIds={['a']}
      />,
    );
    await user.click(screen.getByTestId('c'));
    expect(selected(LIST)).toEqual(['a']);
  });

  it('leaves out onClick when selection is not set or none', () => {
    render(<Collection ids={LIST} />);
    expect(latest.getItemProps('a').onClick).toBeUndefined();
    render(<Collection ids={LIST} selection={KeynavSelection.None} />);
    expect(latest.getItemProps('a').onClick).toBeUndefined();
  });
});

describe('item callbacks', () => {
  const LIST = ['a', 'b', 'c'];

  function createCallbacks() {
    return { onActivate: vi.fn(), onRename: vi.fn(), onMenu: vi.fn() };
  }

  interface CallbackKeys {
    name: 'onActivate' | 'onRename' | 'onMenu';
    keys: string[];
  }
  const CALLBACK_KEYS: CallbackKeys[] = [
    { name: 'onActivate', keys: ['{Enter}', '{NumpadEnter}'] },
    { name: 'onRename', keys: ['{F2}'] },
    { name: 'onMenu', keys: ['{ContextMenu}', '{Shift>}{F10}{/Shift}'] },
  ];

  it.each(CALLBACK_KEYS)(
    'calls $name once with the focused id for each of its keys',
    async ({ name, keys }) => {
      const user = userEvent.setup();
      for (const key of keys) {
        const callbacks = createCallbacks();
        const { unmount } = render(<Collection ids={LIST} {...callbacks} />);
        await user.tab();
        await user.keyboard('{ArrowDown}');
        await user.keyboard(key);
        expect(callbacks[name]).toHaveBeenCalledTimes(1);
        expect(callbacks[name]).toHaveBeenCalledWith('b');
        unmount();
      }
    },
  );

  it('calls onActivate with the first item when focus has not moved yet', async () => {
    const user = userEvent.setup();
    const { onActivate } = createCallbacks();
    render(<Collection ids={LIST} onActivate={onActivate} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledWith('a');
  });

  it('prevents the default action only for a key whose callback is set', () => {
    const { onActivate } = createCallbacks();
    render(<Collection ids={LIST} onActivate={onActivate} />);
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    const rename = new KeyboardEvent('keydown', {
      key: 'F2',
      bubbles: true,
      cancelable: true,
    });
    screen.getByTestId('a').dispatchEvent(enter);
    screen.getByTestId('a').dispatchEvent(rename);
    expect(enter.defaultPrevented).toBe(true);
    expect(rename.defaultPrevented).toBe(false);
  });

  it('does not call a callback for a disabled item', async () => {
    const user = userEvent.setup();
    const callbacks = createCallbacks();
    render(<Collection ids={LIST} disabledIds={['a']} {...callbacks} />);
    await user.tab();
    await user.keyboard('{Enter}{F2}{ContextMenu}');
    Object.values(callbacks).forEach((callback) =>
      expect(callback).toHaveBeenCalledWith('b'),
    );
    Object.values(callbacks).forEach((callback) =>
      expect(callback).not.toHaveBeenCalledWith('a'),
    );
  });

  it('calls the latest callback after a re-render', async () => {
    const user = userEvent.setup();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Collection ids={LIST} onActivate={first} />);
    rerender(<Collection ids={LIST} onActivate={second} />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('a');
  });

  it('calls the callbacks with controlled focus, without moving focus', async () => {
    const user = userEvent.setup();
    const callbacks = createCallbacks();
    const onFocusedIdChange = vi.fn();
    render(
      <Collection
        ids={LIST}
        focusedId='b'
        onFocusedIdChange={onFocusedIdChange}
        {...callbacks}
      />,
    );
    await user.click(screen.getByTestId('container'));
    screen.getByTestId('b').focus();
    await user.keyboard('{Enter}{F2}{ContextMenu}');
    Object.values(callbacks).forEach((callback) =>
      expect(callback).toHaveBeenCalledWith('b'),
    );
    expect(onFocusedIdChange).not.toHaveBeenCalled();
  });

  it('only activates on Enter in multiple selection with the toggle model', async () => {
    const user = userEvent.setup();
    const { onActivate } = createCallbacks();
    render(
      <Collection
        ids={LIST}
        selection={KeynavSelection.Multiple}
        selectionModel={SelectionModel.Toggle}
        onActivate={onActivate}
      />,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onActivate).toHaveBeenCalledWith('a');
    expect(latest.selectedIds).toEqual([]);
    await user.keyboard(' ');
    expect(latest.selectedIds).toEqual(['a']);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it('leaves Enter to the page when there is no onActivate', () => {
    render(<Collection ids={LIST} onRename={vi.fn()} />);
    const enter = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    screen.getByTestId('a').dispatchEvent(enter);
    expect(enter.defaultPrevented).toBe(false);
  });
});

describe('pausing while editing', () => {
  const LIST = ['apple', 'banana', 'cherry'];

  function Editable(props: Partial<UseKeynavOptions> & { type?: string }) {
    const { type = 'text', ...options } = props;
    const nav = useKeynav({ ids: LIST, ...options });
    latest = nav;
    return (
      <ul {...nav.containerProps} data-testid='container'>
        {LIST.map((id) => (
          <li key={id} data-testid={id} {...nav.getItemProps(id)}>
            {id}
            {id === 'banana' && <input aria-label='rename' type={type} />}
          </li>
        ))}
        <button type='button'>outside</button>
      </ul>
    );
  }

  it('keeps letters and arrows in an input inside an item, so focus stays', async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    render(<Editable onActivate={onActivate} />);
    const input = screen.getByLabelText('rename');
    await user.click(input);
    await user.keyboard('chery{ArrowLeft}{ArrowLeft}x{Home}{End}{Enter}');
    expect(input).toHaveValue('chexry');
    expect(input).toHaveFocus();
    expect(latest.focusedId).not.toBe('cherry');
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('does not prevent the default of a key typed in the input', () => {
    render(<Editable />);
    const input = screen.getByLabelText('rename');
    const event = new KeyboardEvent('keydown', {
      key: 'a',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    const arrow = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(arrow);
    expect(event.defaultPrevented).toBe(false);
    expect(arrow.defaultPrevented).toBe(false);
  });

  it('does not feed typeahead while typing, and arrows work again after leaving the field', async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.tab();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByTestId('banana')).toHaveFocus();
    const input = screen.getByLabelText('rename');
    await user.click(input);
    await user.keyboard('c{ArrowDown}');
    expect(input).toHaveFocus();
    expect(latest.focusedId).toBe('banana');
    screen.getByTestId('banana').focus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByTestId('cherry')).toHaveFocus();
    await user.keyboard('a');
    expect(screen.getByTestId('apple')).toHaveFocus();
  });

  it('pauses with controlled focus too', async () => {
    const user = userEvent.setup();
    const onFocusedIdChange = vi.fn();
    const onActivate = vi.fn();
    render(
      <Editable
        focusedId='banana'
        onFocusedIdChange={onFocusedIdChange}
        onActivate={onActivate}
      />,
    );
    const input = screen.getByLabelText('rename');
    await user.click(input);
    await user.keyboard('abc{ArrowDown}{Enter}');
    expect(input).toHaveValue('abc');
    expect(onFocusedIdChange).not.toHaveBeenCalled();
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('pauses the selection keys in the field', async () => {
    const user = userEvent.setup();
    render(
      <Editable
        selection={KeynavSelection.Multiple}
        selectionModel={SelectionModel.Toggle}
      />,
    );
    const input = screen.getByLabelText('rename');
    input.focus();
    await user.keyboard('a b');
    expect(input).toHaveValue('a b');
    expect(latest.selectedIds).toEqual([]);
  });

  it.each(['checkbox', 'radio', 'button'])(
    'does not pause for an input of type %s',
    async (type) => {
      const user = userEvent.setup();
      render(<Editable type={type} />);
      screen.getByLabelText('rename').focus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByTestId('banana')).toHaveFocus();
    },
  );
});
