import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { PaperSlip } from './ui';

const meta = {
  title: 'Art/PaperSlip',
  component: PaperSlip,
  decorators: [
    (Story) => (
      <View style={{ maxWidth: 380, paddingVertical: 16 }}>
        <Story />
      </View>
    ),
  ],
  args: { text: 'Sam still has a crush on the barista', tilt: 0, big: false },
  argTypes: { tilt: { control: { type: 'range', min: -8, max: 8, step: 0.2 } } },
} satisfies Meta<typeof PaperSlip>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Small: Story = {};

/** The size used when a slip is pulled out and shown to everyone. */
export const Big: Story = { args: { big: true } };

export const Tilted: Story = { args: { tilt: -1.2 } };

/** The longest slip allowed (280 characters). */
export const LongestSlip: Story = {
  args: {
    big: true,
    text: 'Okay so the real reason the group trip got cancelled last summer was not the weather. Somebody in this room double-booked the cabin, panicked, and blamed the booking site. I know because I saw the emails. I will not say who. But they are reading this right now and sweating a lot.',
  },
};

/** How slips stack in the "Read slips" list, tilting left and right in turn. */
export const ReadList: Story = {
  render: () => (
    <View style={{ gap: 18 }}>
      {['Someone ate my leftovers. Again.', 'I think Mia and Theo are secretly dating', 'I have never seen Star Wars'].map(
        (text, i) => (
          <PaperSlip key={text} text={text} tilt={i % 2 ? 1.2 : -1.2} />
        ),
      )}
    </View>
  ),
};
