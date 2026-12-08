import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { Label } from './ui';

const meta = {
  title: 'UI/Label',
  component: Label,
  args: { children: 'Your nickname' },
} satisfies Meta<typeof Label>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Long: Story = {
  args: { children: 'A longer label that wraps onto a second line when the screen is narrow enough to need it' },
};
