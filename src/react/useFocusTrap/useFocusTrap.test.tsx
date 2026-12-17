import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { UseFocusTrapOptions } from './types';
import { useFocusTrap } from './useFocusTrap';

interface DialogProps extends Omit<UseFocusTrapOptions, 'initialFocusRef'> {
  /** Names the button that `initialFocusRef` points at, when the test wants one. */
  initial?: string;
  /** Changes which element carries the ref callback, so the trap has to follow it. */
  host?: 'first' | 'second';
}

function Dialog({ initial, host = 'first', ...options }: DialogProps) {
  const initialRef = useRef<HTMLButtonElement>(null);
  const ref = useFocusTrap({
    ...options,
    initialFocusRef: initial ? initialRef : undefined,
  });
  return (
    <>
      <div ref={host === 'first' ? ref : undefined} data-testid='first-host'>
        <button>one</button>
        <button ref={initial === 'two' ? initialRef : undefined}>two</button>
        <button ref={initial === 'three' ? initialRef : undefined}>three</button>
      </div>
      <div ref={host === 'second' ? ref : undefined} data-testid='second-host'>
        <button>other</button>
      </div>
    </>
  );
}

/** A page with an opener button outside the dialog, which owns whether the dialog is mounted. */
function Page({ open, ...props }: DialogProps & { open: boolean }) {
  return (
    <>
      <button>opener</button>
      {open ? <Dialog {...props} /> : null}
    </>
  );
}

/** How many times a spied `addEventListener` or `removeEventListener` was called for keydown. */
function keydownListeners(spy: { mock: { calls: unknown[][] } }) {
  return spy.mock.calls.filter(([type]) => type === 'keydown').length;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useFocusTrap', () => {
  describe('when the element mounts', () => {
    it('moves focus to the first tabbable element', () => {
      render(<Dialog />);
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
    });

    it('moves focus to initialFocusRef instead', () => {
      render(<Dialog initial='three' />);
      expect(screen.getByRole('button', { name: 'three' })).toHaveFocus();
    });

    it('falls back to the first tabbable element when initialFocusRef is empty', () => {
      function EmptyRef() {
        const ref = useFocusTrap({ initialFocusRef: useRef<HTMLElement>(null) });
        return (
          <div ref={ref}>
            <button>one</button>
          </div>
        );
      }
      render(<EmptyRef />);
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
    });

    it('is on by default, and cycles Tab and Shift+Tab inside the element', async () => {
      render(<Dialog />);
      await userEvent.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'three' })).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
    });

    it('returns a ref callback that keeps its identity between renders', () => {
      const seen: unknown[] = [];
      function Probe({ tick }: { tick: number }) {
        seen.push(useFocusTrap({ enabled: tick >= 0 }));
        return null;
      }
      const { rerender } = render(<Probe tick={0} />);
      rerender(<Probe tick={1} />);
      expect(seen[0]).toBe(seen[seen.length - 1]);
    });
  });

  describe('enabled', () => {
    it('does not trap while it is false', async () => {
      render(<Page open enabled={false}></Page>);
      expect(document.body).toHaveFocus();
      await userEvent.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'other' })).toHaveFocus();
    });

    it('activates when it turns true, and deactivates when it turns false', () => {
      const { rerender } = render(<Page open enabled={false} />);
      screen.getByRole('button', { name: 'opener' }).focus();
      rerender(<Page open enabled />);
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      rerender(<Page open enabled={false} />);
      expect(screen.getByRole('button', { name: 'opener' })).toHaveFocus();
    });

    it('stops handling Tab and Escape once it is false', async () => {
      const onDismiss = vi.fn();
      const { rerender } = render(<Page open enabled onDismiss={onDismiss} />);
      rerender(<Page open enabled={false} onDismiss={onDismiss} />);
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).not.toHaveBeenCalled();
    });
  });

  describe('unmount', () => {
    it('deactivates, returns focus to the opener and removes the listener', async () => {
      const onDismiss = vi.fn();
      const { rerender } = render(<Page open={false} onDismiss={onDismiss} />);
      const opener = screen.getByRole('button', { name: 'opener' });
      opener.focus();
      rerender(<Page open onDismiss={onDismiss} />);
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      rerender(<Page open={false} onDismiss={onDismiss} />);
      expect(opener).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('does not return focus when returnFocus is false', () => {
      const { rerender } = render(<Page open={false} returnFocus={false} />);
      screen.getByRole('button', { name: 'opener' }).focus();
      rerender(<Page open returnFocus={false} />);
      const first = screen.getByRole('button', { name: 'one' });
      expect(first).toHaveFocus();
      rerender(<Page open={false} returnFocus={false} />);
      expect(first).not.toBeInTheDocument();
      expect(document.body).toHaveFocus();
    });

    it('follows a change of returnFocus made while the trap is active', () => {
      const { rerender } = render(<Page open={false} />);
      const opener = screen.getByRole('button', { name: 'opener' });
      opener.focus();
      rerender(<Page open returnFocus />);
      rerender(<Page open returnFocus={false} />);
      rerender(<Page open={false} returnFocus={false} />);
      expect(opener).not.toHaveFocus();
    });

    it('returns focus by default, and when returnFocus is true', () => {
      for (const returnFocus of [undefined, true]) {
        const { rerender, unmount } = render(
          <Page open={false} returnFocus={returnFocus} />,
        );
        const opener = screen.getByRole('button', { name: 'opener' });
        opener.focus();
        rerender(<Page open returnFocus={returnFocus} />);
        rerender(<Page open={false} returnFocus={returnFocus} />);
        expect(opener).toHaveFocus();
        unmount();
      }
    });
  });

  describe('Escape', () => {
    it('calls onDismiss once per press', async () => {
      const onDismiss = vi.fn();
      render(<Dialog onDismiss={onDismiss} />);
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('does not close by itself: the caller decides', async () => {
      render(<Dialog onDismiss={vi.fn()} />);
      await userEvent.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      await userEvent.tab({ shift: true });
      expect(screen.getByRole('button', { name: 'three' })).toHaveFocus();
    });

    it('calls the latest onDismiss without re-activating the trap', async () => {
      const first = vi.fn();
      const second = vi.fn();
      const { rerender } = render(<Dialog onDismiss={first} />);
      await userEvent.tab();
      rerender(<Dialog onDismiss={second} />);
      expect(screen.getByRole('button', { name: 'two' })).toHaveFocus();
      await userEvent.keyboard('{Escape}');
      expect(first).not.toHaveBeenCalled();
      expect(second).toHaveBeenCalledTimes(1);
    });

    it('is safe without an onDismiss', async () => {
      render(<Dialog />);
      await userEvent.keyboard('{Escape}');
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
    });
  });

  describe('initialFocusRef', () => {
    it('is read when the trap activates, not when it renders', () => {
      const { rerender } = render(<Page open={false} initial='two' />);
      rerender(<Page open initial='two' />);
      expect(screen.getByRole('button', { name: 'two' })).toHaveFocus();
    });

    it('does not move focus again when it changes while the trap is active', async () => {
      const { rerender } = render(<Dialog initial='two' />);
      await userEvent.tab();
      rerender(<Dialog initial='three' />);
      expect(screen.getByRole('button', { name: 'three' })).toHaveFocus();
    });
  });

  describe('the element changes', () => {
    it('moves the trap to a new element', async () => {
      const { rerender } = render(<Dialog host='first' />);
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      rerender(<Dialog host='second' />);
      expect(screen.getByRole('button', { name: 'other' })).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'other' })).toHaveFocus();
    });

    it('does nothing while no element has the ref', () => {
      function NoElement() {
        useFocusTrap();
        return <button>alone</button>;
      }
      render(<NoElement />);
      expect(document.body).toHaveFocus();
    });
  });

  describe('Strict Mode', () => {
    it('leaves one trap on the stack: one Escape calls onDismiss once', async () => {
      const onDismiss = vi.fn();
      render(
        <StrictMode>
          <Dialog onDismiss={onDismiss} />
        </StrictMode>,
      );
      await userEvent.keyboard('{Escape}');
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('keeps one key listener after mount, and none after unmount', () => {
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      const { unmount } = render(
        <StrictMode>
          <Dialog />
        </StrictMode>,
      );
      expect(keydownListeners(add) - keydownListeners(remove)).toBe(1);
      unmount();
      expect(keydownListeners(add) - keydownListeners(remove)).toBe(0);
    });

    it('still focuses the first tabbable element and returns focus on close', () => {
      const { rerender } = render(
        <StrictMode>
          <Page open={false} />
        </StrictMode>,
      );
      const opener = screen.getByRole('button', { name: 'opener' });
      opener.focus();
      rerender(
        <StrictMode>
          <Page open />
        </StrictMode>,
      );
      expect(screen.getByRole('button', { name: 'one' })).toHaveFocus();
      rerender(
        <StrictMode>
          <Page open={false} />
        </StrictMode>,
      );
      expect(opener).toHaveFocus();
    });

    it('leaves one listener after enabled flips off and on', () => {
      const add = vi.spyOn(document, 'addEventListener');
      const remove = vi.spyOn(document, 'removeEventListener');
      const { rerender } = render(
        <StrictMode>
          <Dialog enabled />
        </StrictMode>,
      );
      act(() => {
        rerender(
          <StrictMode>
            <Dialog enabled={false} />
          </StrictMode>,
        );
      });
      rerender(
        <StrictMode>
          <Dialog enabled />
        </StrictMode>,
      );
      expect(keydownListeners(add) - keydownListeners(remove)).toBe(1);
    });
  });

  describe('two dialogs', () => {
    it('lets the dialog that mounted last handle Tab, then the first one again', async () => {
      function Stacked({ inner }: { inner: boolean }) {
        const outerRef = useFocusTrap();
        const innerRef = useFocusTrap({ enabled: inner });
        return (
          <>
            <div ref={outerRef}>
              <button>outer</button>
            </div>
            <div ref={innerRef}>
              <button>inner</button>
            </div>
          </>
        );
      }
      const { rerender } = render(<Stacked inner={false} />);
      expect(screen.getByRole('button', { name: 'outer' })).toHaveFocus();
      rerender(<Stacked inner />);
      expect(screen.getByRole('button', { name: 'inner' })).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'inner' })).toHaveFocus();
      rerender(<Stacked inner={false} />);
      expect(screen.getByRole('button', { name: 'outer' })).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'outer' })).toHaveFocus();
    });
  });
});
