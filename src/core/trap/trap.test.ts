import { fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFocusTrap } from './trap';
import type { FocusTrap } from './types';

const traps: FocusTrap[] = [];

/** Renders a container in the page and returns it. */
function render(html: string, parent: HTMLElement = document.body): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = html;
  parent.append(container);
  return container;
}

function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No element with id ${id}`);
  return element;
}

/** A trap that the test deactivates afterwards, so no listener leaks into the next test. */
function track(trap: FocusTrap): FocusTrap {
  traps.push(trap);
  return trap;
}

/** Presses a key on the focused element and returns whether the page may still act on it. */
function press(key: string, init: KeyboardEventInit = {}): boolean {
  return fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
}

const THREE_BUTTONS = `
  <button id="first">first</button>
  <button id="middle">middle</button>
  <button id="last">last</button>
`;

afterEach(() => {
  traps.splice(0).forEach((trap) => trap.deactivate());
  document.body.innerHTML = '';
});

describe('createFocusTrap', () => {
  describe('activate', () => {
    it('moves focus to the first tabbable element', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      expect(document.activeElement).toBe(byId('first'));
    });

    it('focuses an initialFocus element', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container, { initialFocus: byId('middle') })).activate();
      expect(document.activeElement).toBe(byId('middle'));
    });

    it('reads initialFocus when it is a function, at activation time', () => {
      const container = render(THREE_BUTTONS);
      let target = byId('middle');
      const trap = track(createFocusTrap(container, { initialFocus: () => target }));
      target = byId('last');
      trap.activate();
      expect(document.activeElement).toBe(byId('last'));
    });

    it.each([
      ['null', () => null],
      ['undefined', () => undefined],
    ])(
      'falls back to the first tabbable element when initialFocus returns %s',
      (_, read) => {
        const container = render(THREE_BUTTONS);
        track(createFocusTrap(container, { initialFocus: read })).activate();
        expect(document.activeElement).toBe(byId('first'));
      },
    );

    it('skips a first element that is disabled, hidden or inert', () => {
      const container = render(`
        <button disabled>off</button>
        <button style="display: none">none</button>
        <button inert>inert</button>
        <button id="real">real</button>
      `);
      track(createFocusTrap(container)).activate();
      expect(document.activeElement).toBe(byId('real'));
    });

    it('does nothing the second time, and keeps the element to return to', () => {
      const outside = render('<button id="outside">outside</button>');
      const container = render(THREE_BUTTONS);
      byId('outside').focus();
      const trap = track(createFocusTrap(container));
      trap.activate();
      trap.activate();
      trap.deactivate();
      expect(document.activeElement).toBe(byId('outside'));
      expect(outside.isConnected).toBe(true);
    });
  });

  describe('Tab and Shift+Tab', () => {
    it('goes from the last tabbable element to the first', async () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      byId('last').focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(byId('first'));
    });

    it('goes from the first tabbable element to the last with Shift+Tab', async () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(byId('last'));
    });

    it('moves through the elements in between as the browser does', async () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      await userEvent.tab();
      expect(document.activeElement).toBe(byId('middle'));
      await userEvent.tab();
      expect(document.activeElement).toBe(byId('last'));
      await userEvent.tab({ shift: true });
      expect(document.activeElement).toBe(byId('middle'));
    });

    it('cycles round the container more than once', async () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      const visited: string[] = [];
      for (let step = 0; step < 6; step += 1) {
        await userEvent.tab();
        visited.push(document.activeElement?.id ?? '');
      }
      expect(visited).toEqual(['middle', 'last', 'first', 'middle', 'last', 'first']);
    });

    it('wraps past a disabled, hidden or inert element at either end', () => {
      const container = render(`
        <button id="offStart" disabled>x</button>
        <button id="noneStart" style="display: none">x</button>
        <button id="a">a</button>
        <button id="b">b</button>
        <button id="hiddenEnd" hidden>x</button>
        <button id="inertEnd" inert>x</button>
        <button id="offEnd" disabled>x</button>
      `);
      track(createFocusTrap(container)).activate();
      byId('b').focus();
      expect(press('Tab')).toBe(false);
      expect(document.activeElement).toBe(byId('a'));
      expect(press('Tab', { shiftKey: true })).toBe(false);
      expect(document.activeElement).toBe(byId('b'));
    });

    it('wraps in tab order when an element has a positive tabindex', () => {
      const container = render(`
        <button id="natural">natural</button>
        <button id="one" tabindex="1">one</button>
      `);
      track(createFocusTrap(container)).activate();
      expect(document.activeElement).toBe(byId('one'));
      byId('natural').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('one'));
      press('Tab', { shiftKey: true });
      expect(document.activeElement).toBe(byId('natural'));
    });

    it('leaves the key to the browser while focus is between the ends', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      byId('middle').focus();
      expect(press('Tab')).toBe(true);
      expect(press('Tab', { shiftKey: true })).toBe(true);
    });

    it('pulls focus back in when it is outside: the first element, or the last with Shift', () => {
      const container = render(THREE_BUTTONS);
      render('<button id="outside">outside</button>');
      track(createFocusTrap(container)).activate();
      byId('outside').focus();
      expect(press('Tab')).toBe(false);
      expect(document.activeElement).toBe(byId('first'));
      byId('outside').focus();
      expect(press('Tab', { shiftKey: true })).toBe(false);
      expect(document.activeElement).toBe(byId('last'));
    });

    it('treats focus on a negative-tabindex element inside as not on the list', () => {
      const container = render(
        `${THREE_BUTTONS}<div id="programmatic" tabindex="-1"></div>`,
      );
      track(createFocusTrap(container)).activate();
      byId('programmatic').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('first'));
      byId('programmatic').focus();
      press('Tab', { shiftKey: true });
      expect(document.activeElement).toBe(byId('last'));
    });

    it('keeps focus on a single tabbable element', () => {
      const container = render('<button id="only">only</button>');
      track(createFocusTrap(container)).activate();
      expect(press('Tab')).toBe(false);
      expect(document.activeElement).toBe(byId('only'));
      expect(press('Tab', { shiftKey: true })).toBe(false);
      expect(document.activeElement).toBe(byId('only'));
    });

    it('catches the key before a nested control can stop it', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      byId('last').addEventListener('keydown', (event) => event.stopPropagation());
      byId('last').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('first'));
    });

    it('ignores Tab with Ctrl, Alt or Meta, and keys that are not Tab or Escape', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      byId('last').focus();
      expect(press('Tab', { ctrlKey: true })).toBe(true);
      expect(press('Tab', { altKey: true })).toBe(true);
      expect(press('Tab', { metaKey: true })).toBe(true);
      expect(press('ArrowDown')).toBe(true);
      expect(press('a')).toBe(true);
      expect(document.activeElement).toBe(byId('last'));
    });

    it('works for a container in another document', () => {
      const frame = document.createElement('iframe');
      document.body.append(frame);
      const frameDocument = frame.contentDocument as Document;
      const container = frameDocument.createElement('div');
      container.innerHTML = '<button id="a">a</button><button id="b">b</button>';
      frameDocument.body.append(container);
      track(createFocusTrap(container)).activate();
      const last = frameDocument.getElementById('b') as HTMLElement;
      last.focus();
      last.dispatchEvent(
        new (frame.contentWindow as Window & typeof globalThis).KeyboardEvent(
          'keydown',
          {
            key: 'Tab',
            bubbles: true,
          },
        ),
      );
      expect(frameDocument.activeElement).toBe(frameDocument.getElementById('a'));
    });
  });

  describe('a container with no tabbable element', () => {
    it('focuses the container itself, giving it tabindex -1', () => {
      const container = render('<p>Nothing to focus</p>');
      track(createFocusTrap(container)).activate();
      expect(container.getAttribute('tabindex')).toBe('-1');
      expect(document.activeElement).toBe(container);
    });

    it('keeps focus on the container for Tab and Shift+Tab', () => {
      const container = render('<p>Nothing to focus</p>');
      track(createFocusTrap(container)).activate();
      expect(press('Tab')).toBe(false);
      expect(document.activeElement).toBe(container);
      expect(press('Tab', { shiftKey: true })).toBe(false);
      expect(document.activeElement).toBe(container);
    });

    it('treats an empty container the same way', () => {
      const container = render('');
      track(createFocusTrap(container)).activate();
      expect(document.activeElement).toBe(container);
    });

    it('removes the tabindex it added when it deactivates', () => {
      const container = render('<p>Nothing to focus</p>');
      const trap = track(createFocusTrap(container));
      trap.activate();
      trap.deactivate();
      expect(container.hasAttribute('tabindex')).toBe(false);
    });

    it('keeps a tabindex the container already had', () => {
      const container = render('<p>Nothing to focus</p>');
      container.setAttribute('tabindex', '0');
      const trap = track(createFocusTrap(container));
      trap.activate();
      expect(container.getAttribute('tabindex')).toBe('0');
      trap.deactivate();
      expect(container.getAttribute('tabindex')).toBe('0');
    });

    it('moves focus to the container when every element is disabled or hidden', () => {
      const container = render(
        '<button disabled>off</button><button hidden>x</button>',
      );
      track(createFocusTrap(container)).activate();
      expect(document.activeElement).toBe(container);
    });

    it('picks up an element that is added after activation', () => {
      const container = render('<p>Nothing to focus</p>');
      track(createFocusTrap(container)).activate();
      container.insertAdjacentHTML('beforeend', '<button id="late">late</button>');
      expect(press('Tab')).toBe(false);
      expect(document.activeElement).toBe(byId('late'));
    });
  });

  describe('Escape', () => {
    it('calls onDismiss once per press', async () => {
      const onDismiss = vi.fn();
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container, { onDismiss })).activate();
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).toHaveBeenCalledTimes(1);
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).toHaveBeenCalledTimes(2);
    });

    it('calls it when focus is on a nested control, even if the control stops the event', () => {
      const onDismiss = vi.fn();
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container, { onDismiss })).activate();
      byId('middle').addEventListener('keydown', (event) => event.stopPropagation());
      byId('middle').focus();
      press('Escape');
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('does not deactivate the trap by itself', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container, { onDismiss: vi.fn() })).activate();
      press('Escape');
      byId('last').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('first'));
    });

    it('is safe without an onDismiss', () => {
      const container = render(THREE_BUTTONS);
      track(createFocusTrap(container)).activate();
      expect(() => press('Escape')).not.toThrow();
    });

    it('is not called before activate or after deactivate', () => {
      const onDismiss = vi.fn();
      const container = render(THREE_BUTTONS);
      const trap = track(createFocusTrap(container, { onDismiss }));
      press('Escape');
      trap.activate();
      trap.deactivate();
      press('Escape');
      expect(onDismiss).not.toHaveBeenCalled();
    });
  });

  describe('deactivate', () => {
    it('returns focus to the element that was focused before activate', () => {
      render('<button id="opener">open</button>');
      const container = render(THREE_BUTTONS);
      byId('opener').focus();
      const trap = track(createFocusTrap(container));
      trap.activate();
      expect(document.activeElement).toBe(byId('first'));
      trap.deactivate();
      expect(document.activeElement).toBe(byId('opener'));
    });

    it('leaves focus where it is when returnFocus is false', () => {
      render('<button id="opener">open</button>');
      const container = render(THREE_BUTTONS);
      byId('opener').focus();
      const trap = track(createFocusTrap(container, { returnFocus: false }));
      trap.activate();
      trap.deactivate();
      expect(document.activeElement).toBe(byId('first'));
    });

    it('returns focus when returnFocus is true', () => {
      render('<button id="opener">open</button>');
      const container = render(THREE_BUTTONS);
      byId('opener').focus();
      const trap = track(createFocusTrap(container, { returnFocus: true }));
      trap.activate();
      trap.deactivate();
      expect(document.activeElement).toBe(byId('opener'));
    });

    it('does not throw when the element to return to has been removed', () => {
      render('<button id="opener">open</button>');
      const container = render(THREE_BUTTONS);
      byId('opener').focus();
      const trap = track(createFocusTrap(container));
      trap.activate();
      byId('opener').remove();
      expect(() => trap.deactivate()).not.toThrow();
    });

    it('stops handling Tab and Escape', () => {
      const onDismiss = vi.fn();
      const container = render(THREE_BUTTONS);
      const trap = track(createFocusTrap(container, { onDismiss }));
      trap.activate();
      trap.deactivate();
      byId('last').focus();
      expect(press('Tab')).toBe(true);
      expect(document.activeElement).toBe(byId('last'));
      press('Escape');
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('removes its key listener from the document', () => {
      const container = render(THREE_BUTTONS);
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      const trap = track(createFocusTrap(container));
      trap.activate();
      trap.deactivate();
      const added = add.mock.calls.filter(([type]) => type === 'keydown');
      const removed = remove.mock.calls.filter(([type]) => type === 'keydown');
      expect(added).toHaveLength(1);
      expect(removed).toEqual(added);
      vi.restoreAllMocks();
    });

    it('does nothing when the trap is not active', () => {
      render('<button id="opener">open</button>');
      const container = render(THREE_BUTTONS);
      byId('opener').focus();
      const trap = track(createFocusTrap(container));
      expect(() => trap.deactivate()).not.toThrow();
      expect(document.activeElement).toBe(byId('opener'));
      trap.activate();
      trap.deactivate();
      byId('middle').focus();
      trap.deactivate();
      expect(document.activeElement).toBe(byId('middle'));
    });

    it('can activate again after it deactivated', () => {
      const container = render(THREE_BUTTONS);
      const trap = track(createFocusTrap(container));
      trap.activate();
      trap.deactivate();
      trap.activate();
      byId('last').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('first'));
    });
  });

  describe('nested traps', () => {
    function renderNested() {
      const outerContainer = render(`
        <button id="outerFirst">outer first</button>
        <div id="innerHost"></div>
        <button id="outerLast">outer last</button>
      `);
      const innerContainer = render(
        '<button id="innerFirst">inner first</button><button id="innerLast">inner last</button>',
        byId('innerHost'),
      );
      return { outerContainer, innerContainer };
    }

    it('lets only the inner trap handle Tab and Escape, then the outer one again', () => {
      const { outerContainer, innerContainer } = renderNested();
      const outerDismiss = vi.fn();
      const innerDismiss = vi.fn();
      const outer = track(createFocusTrap(outerContainer, { onDismiss: outerDismiss }));
      const inner = track(createFocusTrap(innerContainer, { onDismiss: innerDismiss }));
      outer.activate();
      inner.activate();
      expect(document.activeElement).toBe(byId('innerFirst'));

      byId('innerLast').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('innerFirst'));
      press('Tab', { shiftKey: true });
      expect(document.activeElement).toBe(byId('innerLast'));
      press('Escape');
      expect(innerDismiss).toHaveBeenCalledTimes(1);
      expect(outerDismiss).not.toHaveBeenCalled();

      inner.deactivate();
      byId('outerLast').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('outerFirst'));
      press('Escape');
      expect(outerDismiss).toHaveBeenCalledTimes(1);
      expect(innerDismiss).toHaveBeenCalledTimes(1);
    });

    it('returns focus from the inner trap to the element in the outer one', () => {
      const { outerContainer, innerContainer } = renderNested();
      const outer = track(createFocusTrap(outerContainer));
      const inner = track(createFocusTrap(innerContainer));
      outer.activate();
      byId('outerLast').focus();
      inner.activate();
      inner.deactivate();
      expect(document.activeElement).toBe(byId('outerLast'));
    });

    it('keeps the inner trap on top when the outer one deactivates first', () => {
      const { outerContainer, innerContainer } = renderNested();
      const outer = track(createFocusTrap(outerContainer));
      const inner = track(createFocusTrap(innerContainer));
      outer.activate();
      inner.activate();
      outer.deactivate();
      byId('innerLast').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('innerFirst'));
    });

    it('works with traps on two sibling containers, the last activated winning', () => {
      const one = render('<button id="oneA">a</button><button id="oneB">b</button>');
      const two = render('<button id="twoA">a</button><button id="twoB">b</button>');
      track(createFocusTrap(one)).activate();
      const second = track(createFocusTrap(two));
      second.activate();
      byId('twoB').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('twoA'));
      second.deactivate();
      byId('oneB').focus();
      press('Tab');
      expect(document.activeElement).toBe(byId('oneA'));
    });
  });
});
