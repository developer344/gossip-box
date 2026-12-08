import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { fn } from 'storybook/test';
import { Button } from './ui';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { label: 'Drop it in', kind: 'primary', onPress: fn() },
  argTypes: {
    kind: { control: 'inline-radio', options: ['primary', 'ghost', 'host', 'danger'] },
    style: { control: false },
  },
} satisfies Meta<typeof Button>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Primary: Story = {};

export const Ghost: Story = { args: { kind: 'ghost', label: 'Create box' } };

export const Host: Story = { args: { kind: 'host', label: 'Open the box (7)' } };

export const Danger: Story = { args: { kind: 'danger', label: 'Tear up this slip' } };

export const Disabled: Story = { args: { disabled: true } };

/** Shows a spinner in place of the label and ignores presses. */
export const Busy: Story = { args: { busy: true } };

export const HostBusy: Story = { args: { kind: 'host', label: 'Pull a slip', busy: true } };

/** Every kind side by side, as they appear on the host's reveal card. */
export const AllKinds: Story = {
  render: (args) => (
    <View style={{ gap: 12, maxWidth: 420 }}>
      <Button {...args} kind="primary" label="Join" />
      <Button {...args} kind="host" label="Pull the next slip" />
      <Button {...args} kind="ghost" label="Close the box & start fresh" />
      <Button {...args} kind="danger" label="Tear up this slip" />
    </View>
  ),
};
