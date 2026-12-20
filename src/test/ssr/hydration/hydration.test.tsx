import userEvent from '@testing-library/user-event';
import { StrictMode, version } from 'react';
import type { ReactElement } from 'react';
import { KeyboardKey } from '@keys/KeyboardKey';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { stubFixtureBoxes } from '@test/fixtureBoxes';
import { FRUIT_IDS } from '@test/integration/fixtures/constants';
import { Listbox } from '@test/integration/Listbox';
import type { ListboxProps } from '@test/integration/Listbox';
import {
  chord,
  expectFocusAt,
  press,
  readCollection,
} from '@test/integration/keyboardSession';
import { readItemElements } from '../itemElements';
import { BASE_LISTBOX, SERVER_CASES } from '../serverRender/constants';
import {
  HYDRATION_CASES,
  KEY_CASES,
  MEASURED_GRID_NAME,
  SPATIAL_BOXES,
  SPATIAL_NAME,
} from './constants';
import type { HydrationRun } from './types';
import { hydrateMarkup, renderServerMarkup } from './utils';

const WRAPPERS: { name: string; wrap: (element: ReactElement) => ReactElement }[] = [
  { name: 'plain', wrap: (element) => element },
  { name: 'in Strict Mode', wrap: (element) => <StrictMode>{element}</StrictMode> },
];

function propsOf(name: string): Partial<ListboxProps> {
  const found = SERVER_CASES.find((serverCase) => serverCase.name === name);
  if (!found) throw new Error(`No server case named "${name}"`);
  return found.props;
}

/** Server markup for the listbox, rendered where there is no `document`. */
function serverHtml(props: Partial<ListboxProps>): Promise<string> {
  return renderServerMarkup(async () => {
    const { createElement } = await import('react');
    const { Listbox: ServerListbox } = await import('@test/integration/Listbox');
    return createElement(ServerListbox, { ...BASE_LISTBOX, ...props });
  });
}

const { ArrowDown, ArrowRight, ArrowUp } = KeyboardKey;

let run: HydrationRun | undefined;

afterEach(() => {
  run?.root.unmount();
  run?.container.remove();
  run = undefined;
  vi.restoreAllMocks();
});

describe(`hydration on React ${version}`, () => {
  for (const { name: wrapperName, wrap } of WRAPPERS) {
    describe(wrapperName, () => {
      for (const { name, props } of HYDRATION_CASES) {
        it(`${name}: hydrates without a warning or a repaired mismatch`, async () => {
          const html = await serverHtml(props);
          run = await hydrateMarkup(
            html,
            wrap(<Listbox {...BASE_LISTBOX} {...props} />),
          );

          expect(run.logs).toEqual([]);
          expect(run.recoverableErrors).toEqual([]);
          expect(run.container.innerHTML).toBe(html);
        });

        it(`${name}: reuses the server's elements instead of building new ones`, async () => {
          const html = await serverHtml(props);
          run = await hydrateMarkup(
            html,
            wrap(<Listbox {...BASE_LISTBOX} {...props} />),
          );

          const after = [...run.container.querySelectorAll('*')];
          expect(run.serverElements.length).toBeGreaterThan(FRUIT_IDS.length);
          expect(after).toHaveLength(run.serverElements.length);
          after.forEach((element, index) =>
            expect(element).toBe(run?.serverElements[index]),
          );
        });
      }

      for (const { name, key, entersAt, expected } of KEY_CASES) {
        it(`${name}: Tab enters on ${entersAt}${key ? ` and ${key} reaches ${expected}` : ''}`, async () => {
          const props = propsOf(name);
          const html = await serverHtml(props);
          run = await hydrateMarkup(
            html,
            wrap(<Listbox {...BASE_LISTBOX} {...props} />),
          );
          const list = run.container.querySelector<HTMLElement>('[role=listbox]');
          if (!list) throw new Error('The listbox is missing');
          const user = userEvent.setup();

          await user.tab();
          expectFocusAt(readCollection(list), entersAt);
          if (key) expectFocusAt(await press(user, list, chord(key)), expected);
        });
      }

      it(`${SPATIAL_NAME}: hydrates, then moves by position once the items have boxes`, async () => {
        const props = propsOf(SPATIAL_NAME);
        const html = await serverHtml(props);
        run = await hydrateMarkup(html, wrap(<Listbox {...BASE_LISTBOX} {...props} />));
        expect(run.logs).toEqual([]);
        expect(run.recoverableErrors).toEqual([]);
        const list = run.container.querySelector<HTMLElement>('[role=listbox]');
        if (!list) throw new Error('The listbox is missing');
        const user = userEvent.setup();

        // jsdom has no layout, so nothing is measured yet: the layout acts as a vertical list.
        await user.tab();
        expectFocusAt(readCollection(list), FRUIT_IDS[0]);
        expectFocusAt(await press(user, list, chord(ArrowDown)), FRUIT_IDS[1]);

        // The boxes appear, as they do once the browser has laid the items out.
        const elementsById = readItemElements(list);
        stubFixtureBoxes(SPATIAL_BOXES, elementsById);
        expectFocusAt(await press(user, list, chord(ArrowRight)), FRUIT_IDS[4]);
        expectFocusAt(await press(user, list, chord(ArrowUp)), FRUIT_IDS[3]);
      });

      it(`${MEASURED_GRID_NAME}: hydrates without a warning`, async () => {
        const props = propsOf(MEASURED_GRID_NAME);
        const html = await serverHtml(props);
        run = await hydrateMarkup(html, wrap(<Listbox {...BASE_LISTBOX} {...props} />));
        expect(run.logs).toEqual([]);
        expect(run.recoverableErrors).toEqual([]);
      });
    });
  }
});
