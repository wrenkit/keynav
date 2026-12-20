import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, version } from 'react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { DialogList } from '@test/integration/DialogList';
import { FRUIT_ITEMS, LISTBOX_LABEL } from '@test/integration/fixtures/constants';
import {
  chord,
  expectFocusAt,
  press,
  readCollection,
} from '@test/integration/keyboardSession';
import { Listbox } from '@test/integration/Listbox';
import { HYDRATION_CASES, KEY_CASES } from '../hydration/constants';
import type { HydrationRun } from '../hydration/types';
import { hydrateMarkup, renderServerMarkup } from '../hydration/utils';
import { OpenDialog } from '../OpenDialog';
import {
  BASE_LISTBOX,
  DIALOG_BUTTON_LABEL,
  SERVER_CASES,
} from '../serverRender/constants';

const WRAPPERS: { name: string; wrap: (element: ReactElement) => ReactElement }[] = [
  { name: 'plain', wrap: (element) => element },
  { name: 'in Strict Mode', wrap: (element) => <StrictMode>{element}</StrictMode> },
];

const OPEN_LABEL = 'Open';
const CLOSE_LABEL = 'Close';
const DIALOG_LABEL = 'Picker';

let focusSpy: MockInstance<HTMLElement['focus']>;
let run: HydrationRun | undefined;

beforeEach(() => {
  focusSpy = vi.spyOn(HTMLElement.prototype, 'focus');
});

afterEach(() => {
  run?.root.unmount();
  run?.container.remove();
  run = undefined;
  vi.restoreAllMocks();
});

/** The elements `focus()` was called on, in order. */
const focusedElements = () => focusSpy.mock.contexts as HTMLElement[];

/** Lets effects, observers and any frame the hook scheduled finish. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

describe(`no focus() before a key press on React ${version}`, () => {
  for (const { name: wrapperName, wrap } of WRAPPERS) {
    describe(wrapperName, () => {
      for (const { name, props } of SERVER_CASES) {
        it(`${name}: a client render calls focus() on nothing`, async () => {
          render(wrap(<Listbox {...BASE_LISTBOX} {...props} />));
          await settle();
          expect(focusedElements()).toEqual([]);
          expect(document.activeElement).toBe(document.body);
        });
      }

      for (const { name, props } of HYDRATION_CASES) {
        it(`${name}: hydrating server markup calls focus() on nothing`, async () => {
          const html = await renderServerMarkup(async () => {
            const { createElement } = await import('react');
            const { Listbox: ServerListbox } =
              await import('@test/integration/Listbox');
            return createElement(ServerListbox, { ...BASE_LISTBOX, ...props });
          });
          run = await hydrateMarkup(
            html,
            wrap(<Listbox {...BASE_LISTBOX} {...props} />),
          );
          await settle();
          expect(focusedElements()).toEqual([]);
          expect(document.activeElement).toBe(document.body);
        });
      }

      for (const { name, key, entersAt, expected } of KEY_CASES.filter(
        ({ key }) => key,
      )) {
        it(`${name}: the first focus() is Tab's, and ${key} adds exactly one`, async () => {
          const props = SERVER_CASES.find(
            (serverCase) => serverCase.name === name,
          )?.props;
          render(wrap(<Listbox {...BASE_LISTBOX} {...props} />));
          const list = screen.getByRole('listbox', { name: LISTBOX_LABEL });
          const user = userEvent.setup();
          await settle();
          expect(focusedElements()).toEqual([]);

          await user.tab();
          expectFocusAt(readCollection(list), entersAt);
          const afterTab = focusedElements().length;

          expectFocusAt(await press(user, list, chord(key ?? '')), expected);
          expect(focusedElements()).toHaveLength(afterTab + 1);
          expect(focusedElements().at(-1)).toBe(document.activeElement);
        });
      }

      it('a trap that starts disabled calls focus() on nothing until it opens', async () => {
        render(
          wrap(
            <DialogList
              openLabel={OPEN_LABEL}
              dialogLabel={DIALOG_LABEL}
              closeLabel={CLOSE_LABEL}
              list={{ ...BASE_LISTBOX, items: FRUIT_ITEMS }}
            />,
          ),
        );
        await settle();
        expect(focusedElements()).toEqual([]);

        act(() => screen.getByRole('button', { name: OPEN_LABEL }).click());
        await settle();
        const dialog = screen.getByRole('dialog', { name: DIALOG_LABEL });
        expect(focusedElements().length).toBeGreaterThan(0);
        for (const element of focusedElements())
          expect(dialog).toContainElement(element);
      });

      it('a trap that starts enabled focuses its first control, and only inside the dialog', async () => {
        render(wrap(<OpenDialog enabled buttonLabel={DIALOG_BUTTON_LABEL} />));
        await settle();
        const dialog = screen.getByRole('dialog');
        const button = screen.getByRole('button', { name: DIALOG_BUTTON_LABEL });
        expect(focusedElements().length).toBeGreaterThan(0);
        for (const element of focusedElements())
          expect(dialog).toContainElement(element);
        expect(document.activeElement).toBe(button);
      });

      it('a trap that starts disabled calls focus() on nothing', async () => {
        render(wrap(<OpenDialog enabled={false} buttonLabel={DIALOG_BUTTON_LABEL} />));
        await settle();
        expect(focusedElements()).toEqual([]);
        expect(document.activeElement).toBe(document.body);
      });
    });
  }
});
