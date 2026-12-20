import { useFocusTrap } from '@use-focus-trap';
import type { OpenDialogProps } from './types';

/**
 * A dialog that is in the markup from the first render, with a focus trap on it. It is what an
 * app renders when a dialog is open on first load, and it has one tabbable control.
 */
export function OpenDialog({ buttonLabel, ...options }: OpenDialogProps) {
  const trapRef = useFocusTrap(options);
  return (
    <div ref={trapRef} role='dialog' aria-modal='true'>
      <button type='button'>{buttonLabel}</button>
    </div>
  );
}
