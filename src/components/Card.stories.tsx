import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { StyleSheet, Text, View } from 'react-native';
import { fn } from 'storybook/test';
import { C } from '../lib/theme';
import { Button, Card, ErrorText, Field, Label } from './ui';

const st = StyleSheet.create({
  title: { color: C.ink, fontSize: 19, fontWeight: '800' },
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21 },
  hint: { color: C.inkFaint, fontSize: 14, lineHeight: 19 },
});

const meta = {
  title: 'UI/Card',
  component: Card,
  decorators: [
    (Story) => (
      <View style={{ maxWidth: 420 }}>
        <Story />
      </View>
    ),
  ],
  args: {
    children: <Text style={st.muted}>Anything can go inside a card. Children are spaced 12 apart.</Text>,
  },
  argTypes: { children: { control: false }, style: { control: false } },
} satisfies Meta<typeof Card>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Plain: Story = {};

/** The nickname card on the home screen. */
export const Nickname: Story = {
  args: {
    children: (
      <>
        <Label>Your nickname</Label>
        <Field defaultValue="Lola" maxLength={24} />
        <Text style={st.hint}>Friends see who's in the box. Nobody ever sees who wrote which slip.</Text>
      </>
    ),
  },
};

/** "Start a new box" from the home screen. */
export const WithAction: Story = {
  args: {
    children: (
      <>
        <Text style={st.title}>Start a new box</Text>
        <Field placeholder="Box name, e.g. Flat 3B" maxLength={40} />
        <Text style={st.hint}>You'll be the host: you open the box and pull out the slips.</Text>
        <Button label="Create box" kind="ghost" onPress={fn()} />
      </>
    ),
  },
};

/** The host's card is outlined in gold. */
export const Host: Story = {
  args: {
    style: { borderColor: C.gold },
    children: (
      <>
        <Text style={st.title}>You're the host</Text>
        <Text style={st.muted}>
          When everyone is together, open the box. Then you pull the slips out one by one and they pop up on everyone's
          phone.
        </Text>
        <Button label="Open the box (7)" kind="host" onPress={fn()} />
        <Button label="Invite friends" kind="ghost" onPress={fn()} />
      </>
    ),
  },
};

export const WithError: Story = {
  args: {
    children: (
      <>
        <Text style={st.title}>Join a box</Text>
        <Field defaultValue="ZZZZZZ" maxLength={8} />
        <Button label="Join" onPress={fn()} />
        <ErrorText>No box with that code. Check it and try again.</ErrorText>
      </>
    ),
  },
};
