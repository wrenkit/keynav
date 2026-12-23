import { KeyboardKey } from '@keys/KeyboardKey';
import {
  DEFAULT_RETURN_FOCUS,
  PROGRAMMATIC_TABINDEX,
  TABINDEX_ATTRIBUTE,
} from './constants';
import type { FocusTrap, FocusTrapOptions } from './types';
import { createTrapStack, getTabbables } from './utils';

/**
 * The traps that are active now, across every container. Only the last one handles keys. The
 * pure annotation lets a bundler drop it from an app that never creates a trap.
 */
const activeTraps = /* @__PURE__ */ createTrapStack<FocusTrap>();

/**
 * Creates a focus trap for a container: while it is active, Tab and Shift+Tab cycle through the
 * tabbable elements inside it, and Escape calls `onDismiss`. It is framework agnostic and has
 * no effect until `activate` is called.
 *
 * **WCAG 2.1.2 (No Keyboard Trap).** Keeping focus inside a modal region is allowed only when
 * the user can leave with the keyboard. The trap never deactivates itself: Escape calls
 * `onDismiss`, and the caller must respond by calling `deactivate` (and closing the region).
 * Every trap needs an `onDismiss` that does so, or another way out that the keyboard reaches.
 *
 * - **Tab order.** The tabbable elements are the ones the Tab key reaches: not disabled, not
 *   hidden (`hidden`, `display: none`, `visibility: hidden`), not inside an `inert` subtree and
 *   not `tabindex="-1"`. They are read again on every Tab, so elements added or removed while
 *   the trap is active are respected. Tab from the last element goes to the first, and
 *   Shift+Tab from the first goes to the last. Between the ends the browser moves focus. If
 *   focus is outside the container, or on an element Tab does not reach, Tab goes to the first
 *   element and Shift+Tab to the last.
 * - **No tabbable element.** The container itself gets focus. A `tabindex="-1"` is added to it
 *   for that, and removed again on `deactivate`, unless it had a `tabindex` of its own.
 * - **Capture phase.** The key listener is on the container's document, in the capture phase, so
 *   a nested control that stops propagation cannot let focus leave.
 * - **Nesting.** Traps form a stack: only the one activated last handles keys. When it
 *   deactivates, the one activated before it handles keys again.
 * - **Return focus.** `deactivate` focuses the element that was focused before `activate`,
 *   unless `returnFocus` is `false`.
 *
 * Nothing is read from `window` or `document` until `activate` is called.
 */
export function createFocusTrap(
  container: HTMLElement,
  {
    onDismiss,
    initialFocus,
    returnFocus = DEFAULT_RETURN_FOCUS,
  }: FocusTrapOptions = {},
): FocusTrap {
  let ownerDocument: Document | null = null;
  let previouslyFocused: HTMLElement | null = null;
  let addedTabindex = false;

  /** Focuses the container, which needs a tabindex when it has none. */
  const focusContainer = () => {
    if (!container.hasAttribute(TABINDEX_ATTRIBUTE)) {
      container.setAttribute(TABINDEX_ATTRIBUTE, PROGRAMMATIC_TABINDEX);
      addedTabindex = true;
    }
    container.focus();
  };

  const handleTab = (event: KeyboardEvent, doc: Document) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const tabbables = getTabbables(container);
    if (tabbables.length === 0) {
      event.preventDefault();
      focusContainer();
      return;
    }
    const first = tabbables[0];
    const last = tabbables[tabbables.length - 1];
    const current = doc.activeElement as HTMLElement | null;
    const onList = current !== null && tabbables.includes(current);
    const atEdge = event.shiftKey ? current === first : current === last;
    if (onList && !atEdge) return;
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!ownerDocument || !activeTraps.isTop(trap)) return;
    if (event.key === KeyboardKey.Escape) onDismiss?.();
    else if (event.key === KeyboardKey.Tab) handleTab(event, ownerDocument);
  };

  const trap: FocusTrap = {
    activate(focusOnActivate = true) {
      if (ownerDocument) return;
      ownerDocument = container.ownerDocument;
      previouslyFocused = ownerDocument.activeElement as HTMLElement | null;
      activeTraps.push(trap);
      ownerDocument.addEventListener('keydown', handleKeyDown, true);
      if (!focusOnActivate) return;
      const target =
        (typeof initialFocus === 'function' ? initialFocus() : initialFocus) ??
        getTabbables(container)[0];
      if (target) target.focus();
      else focusContainer();
    },
    deactivate() {
      if (!ownerDocument) return;
      ownerDocument.removeEventListener('keydown', handleKeyDown, true);
      ownerDocument = null;
      activeTraps.remove(trap);
      if (addedTabindex) container.removeAttribute(TABINDEX_ATTRIBUTE);
      addedTabindex = false;
      if (returnFocus) previouslyFocused?.focus();
      previouslyFocused = null;
    },
  };
  return trap;
}
