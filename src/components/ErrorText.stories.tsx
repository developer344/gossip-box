import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { ErrorText } from './ui';

const meta = {
  title: 'UI/ErrorText',
  component: ErrorText,
  args: { children: "Couldn't reach the server. Try again in a moment." },
} satisfies Meta<typeof ErrorText>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** With no message it renders nothing, so screens can always include it. */
export const Empty: Story = { args: { children: '' } };
