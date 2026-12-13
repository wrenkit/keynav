import { useState } from 'react';
import { useFocusTrap } from '@use-focus-trap';
import { Listbox } from '../Listbox';
import type { DialogListProps } from './types';

/**
 * A dialog that holds a listbox, the way an app would build a picker: `useFocusTrap` keeps Tab
 * inside and turns Escape into a close, and `useKeynav` (through the listbox) owns the arrows,
 * typeahead and selection inside the list.
 */
export function DialogList({
  openLabel,
  dialogLabel,
  closeLabel,
  list,
  returnFocus,
  keepOpenOnDismiss,
  onDismiss,
}: DialogListProps) {
  const [open, setOpen] = useState(false);
  const trapRef = useFocusTrap({
    enabled: open,
    returnFocus,
    onDismiss: () => {
      onDismiss?.();
      if (!keepOpenOnDismiss) setOpen(false);
    },
  });

  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>
        {openLabel}
      </button>
      {open && (
        <div ref={trapRef} role='dialog' aria-modal='true' aria-label={dialogLabel}>
          <Listbox {...list} />
          <button type='button' onClick={() => setOpen(false)}>
            {closeLabel}
          </button>
        </div>
      )}
    </>
  );
}
