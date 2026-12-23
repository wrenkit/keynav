import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, version } from 'react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { useFocusTrap } from '@use-focus-trap';
import type { HydrationRun } from '../hydration/types';
import { hydrateMarkup, renderServerMarkup } from '../hydration/utils';
import { DIALOG_LABEL, FIRST_BUTTON, OUTSIDE_BUTTON, SECOND_BUTTON } from './constants';

interface DialogProps {
  deferInitialFocusOnHydration?: boolean;
  enabled?: boolean;
  onDismiss?: () => void;
}

/** A dialog with two buttons and a focus trap, the markup of a dialog open on first load. */
function Dialog({ ...options }: DialogProps) {
  const trapRef = useFocusTrap(options);
  return (
    <div ref={trapRef} role='dialog' aria-modal='true' aria-label={DIALOG_LABEL}>
      <button type='button'>{FIRST_BUTTON}</button>
      <button type='button'>{SECOND_BUTTON}</button>
    </div>
  );
}

/** A page with a button outside, and a dialog that opens when that button is pressed. */
function ClientDialog({ deferInitialFocusOnHydration }: DialogProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>
        {OUTSIDE_BUTTON}
      </button>
      {open ? (
        <Dialog deferInitialFocusOnHydration={deferInitialFocusOnHydration} />
      ) : null}
    </>
  );
}

/** A dialog whose trap starts off and is turned on later with `enabled`. */
function EnabledLaterDialog({ deferInitialFocusOnHydration }: DialogProps) {
  const [enabled, setEnabled] = useState(false);
  return (
    <>
      <button type='button' onClick={() => setEnabled(true)}>
        {OUTSIDE_BUTTON}
      </button>
      <Dialog
        deferInitialFocusOnHydration={deferInitialFocusOnHydration}
        enabled={enabled}
      />
    </>
  );
}

const WRAPPERS: { name: string; wrap: (element: ReactElement) => ReactElement }[] = [
  { name: 'plain', wrap: (element) => element },
  { name: 'in Strict Mode', wrap: (element) => <StrictMode>{element}</StrictMode> },
];

const MODES: { name: string; defer: boolean | undefined }[] = [
  { name: 'by default', defer: undefined },
  { name: 'with deferInitialFocusOnHydration: false', defer: false },
  { name: 'with deferInitialFocusOnHydration: true', defer: true },
];

let run: HydrationRun | undefined;
let outside: HTMLButtonElement;

afterEach(() => {
  run?.root.unmount();
  run?.container.remove();
  run = undefined;
  outside?.remove();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

/** Lets effects and anything they scheduled finish. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)));

/** The elements `focus()` was called on, in order. */
const focusedElements = (spy: MockInstance<HTMLElement['focus']>) =>
  spy.mock.contexts as HTMLElement[];

/** Server markup of the dialog, rendered where there is no `document`. */
function serverDialog(props: DialogProps): Promise<string> {
  return renderServerMarkup(async () => {
    const { createElement } = await import('react');
    const { useFocusTrap: serverTrap } = await import('@use-focus-trap');
    function ServerDialog() {
      const trapRef = serverTrap(props);
      return createElement(
        'div',
        {
          ref: trapRef,
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': DIALOG_LABEL,
        },
        createElement('button', { type: 'button' }, FIRST_BUTTON),
        createElement('button', { type: 'button' }, SECOND_BUTTON),
      );
    }
    return createElement(ServerDialog);
  });
}

/** Puts a focused button outside the dialog in the page, as a page loaded with focus there. */
function focusOutsideButton(): void {
  outside = document.createElement('button');
  outside.type = 'button';
  outside.textContent = OUTSIDE_BUTTON;
  document.body.append(outside);
  outside.focus();
}

const button = (name: string) => screen.getByRole('button', { name });

describe(`useFocusTrap and an open dialog in server markup on React ${version}`, () => {
  for (const { name: wrapperName, wrap } of WRAPPERS) {
    describe(wrapperName, () => {
      for (const { name: modeName, defer } of MODES) {
        const deferred = defer === true;

        it(`${modeName}: ${deferred ? 'leaves focus where it was' : 'moves focus into the dialog'} on hydration`, async () => {
          const html = await serverDialog({ deferInitialFocusOnHydration: defer });
          focusOutsideButton();
          const spy = vi.spyOn(HTMLElement.prototype, 'focus');
          run = await hydrateMarkup(
            html,
            wrap(<Dialog deferInitialFocusOnHydration={defer} />),
          );
          await settle();

          expect(run.logs).toEqual([]);
          expect(run.recoverableErrors).toEqual([]);
          const dialog = screen.getByRole('dialog', { name: DIALOG_LABEL });
          if (deferred) {
            expect(focusedElements(spy)).toEqual([]);
            expect(document.activeElement).toBe(outside);
          } else {
            expect(focusedElements(spy).length).toBeGreaterThan(0);
            for (const element of focusedElements(spy))
              expect(dialog).toContainElement(element);
            expect(document.activeElement).toBe(button(FIRST_BUTTON));
          }
        });

        it(`${modeName}: Tab and Shift+Tab cycle inside the dialog after hydration`, async () => {
          const html = await serverDialog({ deferInitialFocusOnHydration: defer });
          focusOutsideButton();
          run = await hydrateMarkup(
            html,
            wrap(<Dialog deferInitialFocusOnHydration={defer} />),
          );
          await settle();
          const user = userEvent.setup();

          if (deferred) {
            // Focus is still outside, so Tab goes to the first button and Shift+Tab to the last.
            await user.tab();
            expect(button(FIRST_BUTTON)).toHaveFocus();
          } else {
            expect(button(FIRST_BUTTON)).toHaveFocus();
          }
          await user.tab();
          expect(button(SECOND_BUTTON)).toHaveFocus();
          await user.tab();
          expect(button(FIRST_BUTTON)).toHaveFocus();
          await user.tab({ shift: true });
          expect(button(SECOND_BUTTON)).toHaveFocus();
          await user.tab({ shift: true });
          expect(button(FIRST_BUTTON)).toHaveFocus();
        });

        it(`${modeName}: Escape calls onDismiss after hydration`, async () => {
          const onDismiss = vi.fn();
          const html = await serverDialog({
            deferInitialFocusOnHydration: defer,
            onDismiss,
          });
          focusOutsideButton();
          run = await hydrateMarkup(
            html,
            wrap(<Dialog deferInitialFocusOnHydration={defer} onDismiss={onDismiss} />),
          );
          await settle();
          const user = userEvent.setup();

          await user.keyboard('{Escape}');
          expect(onDismiss).toHaveBeenCalledTimes(1);
        });
      }

      it('with deferInitialFocusOnHydration: true, a dialog opened on the client still moves focus in', async () => {
        render(wrap(<ClientDialog deferInitialFocusOnHydration />));
        await settle();
        const spy = vi.spyOn(HTMLElement.prototype, 'focus');

        await userEvent.setup().click(button(OUTSIDE_BUTTON));
        await settle();

        expect(focusedElements(spy).length).toBeGreaterThan(0);
        expect(button(FIRST_BUTTON)).toHaveFocus();
      });

      it('with deferInitialFocusOnHydration: true, a trap turned on later with enabled still moves focus in', async () => {
        render(wrap(<EnabledLaterDialog deferInitialFocusOnHydration />));
        await settle();
        expect(button(FIRST_BUTTON)).not.toHaveFocus();

        await userEvent.setup().click(button(OUTSIDE_BUTTON));
        await settle();

        expect(button(FIRST_BUTTON)).toHaveFocus();
      });

      it('with deferInitialFocusOnHydration: true, a dialog opened on the client after hydration still moves focus in', async () => {
        const html = await renderServerMarkup(async () => {
          const { createElement } = await import('react');
          return createElement('div', null, 'page');
        });
        run = await hydrateMarkup(
          html,
          wrap(<ClientDialog deferInitialFocusOnHydration />),
        );
        await settle();

        await userEvent.setup().click(button(OUTSIDE_BUTTON));
        await settle();

        expect(button(FIRST_BUTTON)).toHaveFocus();
      });
    });
  }
});
