export const createFocusTrapExample = `import { createFocusTrap } from '@wrenkit/keynav/trap';

const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
const trap = createFocusTrap(dialog, {
  onDismiss: () => close(),
  initialFocus: document.querySelector<HTMLInputElement>('#name')!,
});

function open() {
  dialog.hidden = false;
  trap.activate();
}

function close() {
  trap.deactivate();
  dialog.hidden = true;
}
`;
