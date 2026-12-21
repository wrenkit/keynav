import { REPORT_SCOPES } from '@reports/reportScope';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { action } from 'storybook/actions';
import { expect, userEvent, waitFor } from 'storybook/test';
import { coreDemosContent } from '@content/coreDemos';
import { KeyLegendGroupOptions } from '@decorators/KeyLegend';
import { VanillaFocusTrap } from '@demos/VanillaFocusTrap';
import type { VanillaTrapActions } from '@demos/VanillaFocusTrap';

const { trap, controls } = coreDemosContent;

const trapActions: VanillaTrapActions = {
  onOpen: action('onOpen'),
  onClose: action('onClose'),
  onEscape: action('onEscape'),
};

function VanillaDialogTrapDemo(props: ComponentProps<typeof VanillaFocusTrap>) {
  return <VanillaFocusTrap {...props} actions={trapActions} />;
}

const meta = {
  title: 'Core/createFocusTrap',
  component: VanillaDialogTrapDemo,
  argTypes: {
    openLabel: { table: { disable: true } },
    closeLabel: { table: { disable: true } },
    title: { table: { disable: true } },
    description: { table: { disable: true } },
    fieldLabel: { table: { disable: true } },
    saveLabel: { table: { disable: true } },
    stateReadout: { table: { disable: true } },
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
  },
  args: {
    ...trap,
    initialFocus: true,
    returnFocus: true,
  },
  parameters: {
    reportScope: REPORT_SCOPES.coreFocusTrap,
    keyLegend: [KeyLegendGroupOptions.FocusTrap],
  },
} satisfies Meta<typeof VanillaDialogTrapDemo>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A modal dialog trapped with `createFocusTrap` and plain DOM APIs, with no `useFocusTrap`. */
export const VanillaDialogTrap: Story = {
  play: async ({ args, canvas }) => {
    // The vanilla demo is mounted into its host in an effect, after the first render.
    await waitFor(() =>
      expect(canvas.getAllByRole('button').length).toBeGreaterThan(0),
    );
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: args.openLabel })).toHaveFocus();
  },
};
