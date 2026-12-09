import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button';
import { ButtonSizeOptions, ButtonVariantOptions } from '../enums';

const meta = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    a11y: { element: '#storybook-root' },
  },
  argTypes: {
    size: { control: 'select', options: Object.values(ButtonSizeOptions) },
    variant: { control: 'select', options: Object.values(ButtonVariantOptions) },
  },
  args: {
    children: 'Button',
    size: ButtonSizeOptions.Medium,
    variant: ButtonVariantOptions.Primary,
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
