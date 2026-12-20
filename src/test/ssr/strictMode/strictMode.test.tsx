import { render } from '@testing-library/react';
import { StrictMode, version } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KeynavLayout } from '@react';
import { KeyboardKey } from '@keys/KeyboardKey';
import { installFakeResizeObserver } from '@test/fakeResizeObserver';
import type { FakeResizeObserverHandle } from '@test/fakeResizeObserver';
import { stubFixtureBoxes } from '@test/fixtureBoxes';
import { FRUIT_IDS, FRUIT_ITEMS } from '@test/integration/fixtures/constants';
import {
  chord,
  expectFocusAt,
  expectSingleTabStop,
  press,
  readCollection,
} from '@test/integration/keyboardSession';
import { Listbox } from '@test/integration/Listbox';
import { readItemElements } from '../itemElements';
import { renderStrictListbox } from './utils';
import { getSpatialTargetId } from '@spatial';
import { BASE_LISTBOX } from '../serverRender/constants';
import { SPATIAL_BOXES } from '../hydration/constants';
import { STRICT_CASES } from './constants';

const { ArrowDown, ArrowRight, ArrowUp, End } = KeyboardKey;

let observers: FakeResizeObserverHandle;

beforeEach(() => {
  observers = installFakeResizeObserver();
});

afterEach(() => {
  observers.restore();
});

describe(`Strict Mode on React ${version}`, () => {
  for (const { name, props, entersAt, afterDown } of STRICT_CASES) {
    describe(name, () => {
      it('mounts with one tab stop and no focus on any item', () => {
        const { list } = renderStrictListbox(props);
        expectSingleTabStop(list);
        expect(readCollection(list).focusedId).toBeNull();
      });

      it('enters on the expected item and moves one step per key', async () => {
        const { list, enter, user } = renderStrictListbox(props);
        await enter();
        expectFocusAt(readCollection(list), entersAt);
        expectFocusAt(await press(user, list, chord(ArrowDown)), afterDown);
      });

      it('calls no change callback just by mounting', () => {
        const onFocusedIdChange = vi.fn();
        render(
          <StrictMode>
            <Listbox {...props} onFocusedIdChange={onFocusedIdChange} />
          </StrictMode>,
        );
        expect(onFocusedIdChange).not.toHaveBeenCalled();
      });
    });
  }

  it('registers an item added after mount exactly once', async () => {
    const extra = { id: 'elderberry', label: 'Elderberry' };
    const view = renderStrictListbox(BASE_LISTBOX);
    view.update({ ...BASE_LISTBOX, items: [...FRUIT_ITEMS, extra] });
    await view.enter();
    expectFocusAt(await press(view.user, view.list, chord(End)), extra.id);
  });

  it('forgets an item removed after mount', async () => {
    const view = renderStrictListbox(BASE_LISTBOX);
    view.update({ ...BASE_LISTBOX, items: FRUIT_ITEMS.slice(0, 3) });
    await view.enter();
    expectFocusAt(await press(view.user, view.list, chord(End)), FRUIT_IDS[2]);
  });

  describe('the geometry observer', () => {
    const SPATIAL = {
      ...BASE_LISTBOX,
      layout: KeynavLayout.Spatial,
      spatialHandler: getSpatialTargetId,
    };
    const watching = () =>
      observers.instances.filter(({ observed }) => observed.length > 0);

    it('watches the container once, not once per mount', () => {
      const { list } = renderStrictListbox(SPATIAL);
      expect(watching()).toHaveLength(1);
      expect(watching()[0].observed).toEqual([list]);
    });

    it('lets go of the container when the collection unmounts', () => {
      const { unmount } = renderStrictListbox(SPATIAL);
      unmount();
      expect(watching()).toEqual([]);
    });

    it('is not created at all for a layout that needs no geometry', () => {
      renderStrictListbox(BASE_LISTBOX);
      expect(observers.instances).toEqual([]);
    });

    it('moves by position once the items have boxes', async () => {
      const { list, enter, user } = renderStrictListbox(SPATIAL);
      const elementsById = readItemElements(list);
      stubFixtureBoxes(SPATIAL_BOXES, elementsById);
      await enter();
      expectFocusAt(readCollection(list), FRUIT_IDS[0]);
      expectFocusAt(await press(user, list, chord(ArrowDown)), FRUIT_IDS[1]);
      expectFocusAt(await press(user, list, chord(ArrowRight)), FRUIT_IDS[4]);
      expectFocusAt(await press(user, list, chord(ArrowUp)), FRUIT_IDS[3]);
    });
  });
});
