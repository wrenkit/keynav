import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createFocusTrap } from '@trap';
import type { UseFocusTrapOptions, UseFocusTrapResult } from './types';

/**
 * A focus trap for one element, the React side of `createFocusTrap` from
 * `@wrenkit/keynav/trap`. Put the returned ref callback on the element that holds the dialog:
 * while it is mounted and `enabled`, Tab and Shift+Tab cycle inside it and Escape calls
 * `onDismiss`.
 *
 * **WCAG 2.1.2 (No Keyboard Trap).** The trap never closes the dialog. Respond to `onDismiss` by
 * turning `enabled` off or unmounting the element, so keyboard users can always leave.
 *
 * - The trap activates once the element is mounted and `enabled`, moving focus to
 *   `initialFocusRef` or the first tabbable element. It deactivates when `enabled` turns off,
 *   the element goes away or the component unmounts, and then returns focus to the element
 *   focused before it activated, unless `returnFocus` is `false`.
 * - It is safe under Strict Mode: each activation is paired with a deactivation, so one trap is
 *   left on the stack.
 * - `initialFocusRef` is read when the trap activates. The latest `onDismiss` is always the one
 *   called, and changing it does not activate the trap again. Changing `returnFocus` does.
 * - Nothing reads `window` or `document` during render, so it renders on the server.
 *
 * @example
 * ```tsx
 * const ref = useFocusTrap({ enabled: open, onDismiss: () => setOpen(false) });
 * return open ? (
 *   <div ref={ref} role='dialog' aria-modal='true' aria-label={label}>
 *     <button onClick={() => setOpen(false)}>Close</button>
 *   </div>
 * ) : null;
 * ```
 */
export function useFocusTrap({
  enabled = true,
  onDismiss,
  initialFocusRef,
  returnFocus,
  deferInitialFocusOnHydration,
}: UseFocusTrapOptions = {}): UseFocusTrapResult {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;
  const hydrating = useSyncExternalStore(
    () => () => {},
    () => false,
    () => true,
  );
  const hydrationActivation = useRef<boolean | null>(null);
  if (hydrationActivation.current === null) {
    // The ref callback sets state, so the trap activates in a later commit, after hydration
    // has finished. Remember whether this first render was the hydration render.
    hydrationActivation.current = hydrating && enabled;
  }

  useEffect(() => {
    if (!enabled || !element) return;
    const trap = createFocusTrap(element, {
      onDismiss: () => onDismissRef.current?.(),
      initialFocus: initialFocusRef?.current ?? undefined,
      returnFocus,
    });
    trap.activate(!(deferInitialFocusOnHydration && hydrationActivation.current));
    hydrationActivation.current = false;
    return () => trap.deactivate();
  }, [enabled, element, returnFocus]);

  return useCallback((node) => setElement(node), []);
}
