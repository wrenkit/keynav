import { REPORT_SCOPES } from '@reports/reportScope';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useId, useRef, useState } from 'react';
import { action } from 'storybook/actions';
import { expect, userEvent } from 'storybook/test';
import { focusTrapContent } from '@content/focusTrap';
import { KeyLegendGroupOptions } from '@decorators/KeyLegend';
import { useFocusTrap } from '../useFocusTrap';
import { NestedDialogs } from './NestedDialogs';
import type { UseFocusTrapOptions } from '../types';

const { controls, ...demo } = focusTrapContent;

/** Storybook action handlers for the dialog events. */
export interface FocusTrapEvents {
  onOpen?: (dialog: string) => void;
  onClose?: (dialog: string, reason: 'escape' | 'button') => void;
  onEscape?: (dialog: string) => void;
}

function FocusTrapDemo({
  initialFocus = true,
  returnFocus,
  onOpen,
  onClose,
  onEscape,
}: Pick<UseFocusTrapOptions, 'returnFocus'> &
  FocusTrapEvents & { initialFocus?: boolean }) {
  const { openLabel, dialog } = demo;
  const [open, setOpen] = useState(false);
  const closeReason = useRef<'escape' | 'button'>('button');
  const fieldRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const close = () => {
    setOpen(false);
    onClose?.(dialog.title, closeReason.current);
    closeReason.current = 'button';
  };
  const trapRef = useFocusTrap({
    enabled: open,
    onDismiss: () => {
      onEscape?.(dialog.title);
      closeReason.current = 'escape';
      close();
    },
    initialFocusRef: initialFocus ? fieldRef : undefined,
    returnFocus,
  });

  return (
    <div className='focus-trap-demo'>
      <button
        type='button'
        className='focus-trap-demo__button'
        onClick={() => {
          setOpen(true);
          onOpen?.(dialog.title);
        }}
      >
        {openLabel}
      </button>
      {open && (
        <div
          ref={trapRef}
          role='dialog'
          aria-modal='true'
          aria-labelledby={titleId}
          aria-describedby={descriptionId}
          className='focus-trap-demo__dialog'
        >
          <button type='button' className='focus-trap-demo__button' onClick={close}>
            {dialog.closeLabel}
          </button>
          <h2 id={titleId} className='focus-trap-demo__title'>
            {dialog.title}
          </h2>
          <p id={descriptionId}>{dialog.description}</p>
          <input
            ref={fieldRef}
            type='text'
            aria-label={dialog.fieldLabel}
            className='focus-trap-demo__field'
          />
          <button type='button' className='focus-trap-demo__button' onClick={close}>
            {dialog.saveLabel}
          </button>
        </div>
      )}
    </div>
  );
}

const meta = {
  parameters: { reportScope: REPORT_SCOPES.focusTrap },
  title: 'React/useFocusTrap',
  component: FocusTrapDemo,
  argTypes: {
    initialFocus: {
      description: controls.initialFocus,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
    returnFocus: {
      description: controls.returnFocus,
      control: 'boolean',
      table: { category: 'Options', defaultValue: { summary: 'true' } },
    },
    onOpen: { table: { disable: true } },
    onClose: { table: { disable: true } },
    onEscape: { table: { disable: true } },
  },
  args: {
    initialFocus: true,
    returnFocus: true,
    onOpen: action('onOpen'),
    onClose: action('onClose'),
    onEscape: action('onEscape'),
  },
} satisfies Meta<typeof FocusTrapDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Tab from the top of the page moves focus to the first control: the button that opens the dialog. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: demo.openLabel })).toHaveFocus();
  },
};

/** A second dialog opened from inside the first: Tab stays in the top one, Escape closes one at a time. */
export const NestedDialogsStory: Story = {
  name: 'Nested Dialogs',
  render: ({ onOpen, onClose, onEscape }) => (
    <NestedDialogs onOpen={onOpen} onClose={onClose} onEscape={onEscape} />
  ),
  parameters: {
    reportScope: REPORT_SCOPES.focusTrap,
    controls: { disable: true },
    keyLegend: [KeyLegendGroupOptions.FocusTrap],
  },
  play: async ({ canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button')).toHaveFocus();
  },
};
