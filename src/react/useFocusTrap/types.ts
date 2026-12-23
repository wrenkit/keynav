import type { RefObject } from 'react';
import type { FocusTrapOptions } from '@trap';

/**
 * Options for {@link useFocusTrap}. All are optional.
 */
export interface UseFocusTrapOptions extends Pick<
  FocusTrapOptions,
  'onDismiss' | 'returnFocus'
> {
  /**
   * Whether the trap is on. Defaults to `true`. Turning it off deactivates the trap, which
   * returns focus to the element focused before it activated (unless `returnFocus` is `false`).
   */
  enabled?: boolean;
  /**
   * Called once each time Escape is pressed while this trap is the active one. The trap does not
   * close anything by itself: respond by turning `enabled` off or unmounting the element, or
   * keyboard users have no way out (WCAG 2.1.2). The latest function is always the one called.
   */
  onDismiss?: FocusTrapOptions['onDismiss'];
  /**
   * The element that gets focus when the trap activates, instead of the first tabbable element.
   * Read at activation. An empty ref falls back to the first tabbable element.
   */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /**
   * Whether deactivating returns focus to the element focused before activation. Defaults to
   * `true`. Changing it while the trap is active activates the trap again.
   */
  returnFocus?: FocusTrapOptions['returnFocus'];
  /**
   * Whether a trap that first activates while server-rendered markup hydrates leaves focus
   * where it is, instead of moving it into the dialog. Defaults to `false`: an already-open
   * dialog takes focus once the page hydrates, as a dialog opened on the client does. With
   * `true`, that dialog is still trapped (Tab and Shift+Tab cycle inside it and Escape calls
   * `onDismiss`) but nothing inside it is focused. A dialog opened later on the client, or a
   * trap turned on later with `enabled`, still moves focus in.
   */
  deferInitialFocusOnHydration?: boolean;
}

/**
 * What {@link useFocusTrap} returns: a ref callback for the element that holds the trap. Its
 * identity never changes.
 */
export type UseFocusTrapResult = (element: HTMLElement | null) => void;
