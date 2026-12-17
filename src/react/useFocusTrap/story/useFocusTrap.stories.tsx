import type { Meta, StoryObj } from '@storybook/react-vite';
import { useId, useRef, useState } from 'react';
import { expect, userEvent } from 'storybook/test';
import { focusTrapContent } from '@content/focusTrap';
import type { FocusTrapDemoContent } from '@content/focusTrap';
import { useFocusTrap } from '../useFocusTrap';
import type { UseFocusTrapOptions } from '../types';

const { controls, ...demo } = focusTrapContent;

function FocusTrapDemo({
  openLabel,
  dialog,
  initialFocus = true,
  returnFocus,
}: FocusTrapDemoContent &
  Pick<UseFocusTrapOptions, 'returnFocus'> & { initialFocus?: boolean }) {
  const [open, setOpen] = useState(false);
  const fieldRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const close = () => setOpen(false);
  const trapRef = useFocusTrap({
    enabled: open,
    onDismiss: close,
    initialFocusRef: initialFocus ? fieldRef : undefined,
    returnFocus,
  });

  return (
    <div className='focus-trap-demo'>
      <button
        type='button'
        className='focus-trap-demo__button'
        onClick={() => setOpen(true)}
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
  title: 'React/useFocusTrap',
  component: FocusTrapDemo,
  argTypes: {
    initialFocus: { description: controls.initialFocus, control: 'boolean' },
    returnFocus: { description: controls.returnFocus, control: 'boolean' },
  },
  args: {
    ...demo,
    initialFocus: true,
    returnFocus: true,
  },
} satisfies Meta<typeof FocusTrapDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Tab from the top of the page moves focus to the first control: the button that opens the dialog. */
export const Playground: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: args.openLabel })).toHaveFocus();
  },
};
