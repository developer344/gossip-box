import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { TextInputProps } from 'react-native';
import { fn } from 'storybook/test';
import { C, F } from '../lib/theme';
import { Field } from './ui';

/** Keeps the typed text in state so the field can be typed into in Storybook. */
function TypeableField(props: TextInputProps) {
  const [value, setValue] = useState(props.value ?? '');
  return (
    <Field
      {...props}
      value={value}
      onChangeText={(t) => {
        setValue(t);
        props.onChangeText?.(t);
      }}
    />
  );
}

const meta = {
  title: 'UI/Field',
  component: Field,
  render: (args) => <TypeableField {...args} />,
  args: { onChangeText: fn(), placeholder: 'e.g. Lola', maxLength: 24 },
  argTypes: { style: { control: false } },
} satisfies Meta<typeof Field>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Nickname: Story = { args: { autoCapitalize: 'words' } };

export const Filled: Story = { args: { value: 'Lola' } };

/** The join-code field from the home screen. */
export const JoinCode: Story = {
  args: {
    placeholder: '6-letter code',
    autoCapitalize: 'characters',
    maxLength: 8,
    value: 'QX7KPM',
    style: { fontSize: 22, letterSpacing: 6, fontWeight: '700', textAlign: 'center' },
  },
};

/** The slip-writing box, with the handwriting font. */
export const Slip: Story = {
  args: {
    placeholder: 'Spill it… nobody will know it was you',
    multiline: true,
    maxLength: 280,
    style: { minHeight: 110, textAlignVertical: 'top', fontFamily: F.handLight, fontSize: 22, lineHeight: 26 },
  },
};

export const NotEditable: Story = {
  args: { value: 'Flat 3B', editable: false, style: { color: C.inkFaint } },
};
