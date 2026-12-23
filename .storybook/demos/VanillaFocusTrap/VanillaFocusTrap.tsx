import { useEffect, useRef } from 'react';
import { createFocusTrap } from '@trap';
import type { FocusTrap } from '@trap';
import { createTrapElement } from './utils';
import type { VanillaFocusTrapProps } from './types';

/**
 * A dialog focus trap built with plain DOM APIs and `createFocusTrap` from
 * `@wrenkit/keynav/trap`, with no `useFocusTrap`. React only hosts the empty `div`.
 */
export function VanillaFocusTrap(props: VanillaFocusTrapProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const { initialFocus = true, returnFocus = true } = props;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const content = latest.current;
    const actions = content.actions ?? {};
    const root = createTrapElement('div', 'focus-trap-demo vanilla-demo');
    root.setAttribute('data-vanilla-core', '');
    const opener = createTrapElement(
      'button',
      'focus-trap-demo__button',
      content.openLabel,
    );
    opener.type = 'button';
    const readout = createTrapElement('output', 'keynav-playground__readout');
    const showState = (open: boolean) => {
      const { stateReadout } = content;
      readout.textContent = `${stateReadout.label}: ${open ? stateReadout.open : stateReadout.closed}`;
    };
    showState(false);
    root.append(opener, readout);
    host.append(root);

    let trap: FocusTrap | null = null;
    let dialog: HTMLElement | null = null;

    const close = () => {
      if (!trap || !dialog) return;
      trap.deactivate();
      dialog.remove();
      trap = null;
      dialog = null;
      showState(false);
      actions.onClose?.(content.title);
    };

    const open = () => {
      if (dialog) return;
      const titleId = 'vanilla-trap-title';
      const descriptionId = 'vanilla-trap-description';
      dialog = createTrapElement('div', 'focus-trap-demo__dialog');
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-labelledby', titleId);
      dialog.setAttribute('aria-describedby', descriptionId);
      const closeButton = createTrapElement(
        'button',
        'focus-trap-demo__button',
        content.closeLabel,
      );
      closeButton.type = 'button';
      closeButton.addEventListener('click', close);
      const title = createTrapElement('h2', 'focus-trap-demo__title', content.title);
      title.id = titleId;
      const description = createTrapElement('p', '', content.description);
      description.id = descriptionId;
      const field = createTrapElement('input', 'focus-trap-demo__field');
      field.type = 'text';
      field.setAttribute('aria-label', content.fieldLabel);
      const save = createTrapElement(
        'button',
        'focus-trap-demo__button',
        content.saveLabel,
      );
      save.type = 'button';
      save.addEventListener('click', close);
      dialog.append(closeButton, title, description, field, save);
      root.insertBefore(dialog, readout);
      trap = createFocusTrap(dialog, {
        onDismiss: () => {
          actions.onEscape?.(content.title);
          close();
        },
        initialFocus: initialFocus ? field : undefined,
        returnFocus,
      });
      trap.activate();
      showState(true);
      actions.onOpen?.(content.title);
    };

    opener.addEventListener('click', open);
    return () => {
      trap?.deactivate();
      root.remove();
    };
  }, [initialFocus, returnFocus]);

  return <div ref={hostRef} />;
}
