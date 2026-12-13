export const useFocusTrapExample = `import { useRef, useState } from 'react';
import { useFocusTrap } from '@wrenkit/keynav/use-focus-trap';

export function RenameDialog({ labels }: { labels: { open: string; title: string; close: string } }) {
  const [open, setOpen] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const trapRef = useFocusTrap({
    enabled: open,
    onDismiss: () => setOpen(false),
    initialFocusRef: fieldRef,
  });

  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>
        {labels.open}
      </button>
      {open && (
        <div ref={trapRef} role='dialog' aria-modal='true' aria-label={labels.title}>
          <input ref={fieldRef} aria-label={labels.title} />
          <button type='button' onClick={() => setOpen(false)}>
            {labels.close}
          </button>
        </div>
      )}
    </>
  );
}
`;

export const useFocusTrapCoreExample = `import { createFocusTrap } from '@wrenkit/keynav/trap';

const trap = createFocusTrap(dialogElement, {
  onDismiss: () => trap.deactivate(),
  returnFocus: true,
});

trap.activate();
`;
