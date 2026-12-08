import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { View } from 'react-native';
import { GossipBoxArt } from './GossipBoxArt';
import { Button } from './ui';

const meta = {
  title: 'Art/GossipBoxArt',
  component: GossipBoxArt,
  decorators: [
    (Story) => (
      <View style={{ alignItems: 'center', paddingTop: 40 }}>
        <Story />
      </View>
    ),
  ],
  args: { count: 3, open: false, bump: 0, size: 240 },
  argTypes: {
    count: { control: { type: 'number', min: 0 } },
    size: { control: { type: 'range', min: 120, max: 360, step: 10 } },
    bump: { control: { type: 'number', min: 0 }, description: 'Change it to make the box wobble' },
  },
} satisfies Meta<typeof GossipBoxArt>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Empty: Story = { args: { count: 0 } };

export const OneSlip: Story = { args: { count: 1 } };

/** Open during the reveal: up to 5 slips peek out of the top. */
export const Open: Story = { args: { count: 12, open: true } };

/** The small box on the home screen, with a caption sticker in place of the count. */
export const HomeScreen: Story = { args: { count: 0, size: 200, caption: 'shh…' } };

/** Drop slips in and open the lid to see the animations. */
export const Playground: Story = {
  render: function Render(args) {
    const [count, setCount] = useState(args.count);
    const [bump, setBump] = useState(0);
    const [open, setOpen] = useState(args.open);
    return (
      <View style={{ alignItems: 'center', gap: 28 }}>
        <GossipBoxArt {...args} count={count} bump={bump} open={open} />
        <View style={{ gap: 12, width: 280 }}>
          <Button
            label="Drop a slip in"
            onPress={() => {
              setCount((c) => c + 1);
              setBump((b) => b + 1);
            }}
          />
          <Button label={open ? 'Close the lid' : 'Open the lid'} kind="host" onPress={() => setOpen((o) => !o)} />
        </View>
      </View>
    );
  },
};
