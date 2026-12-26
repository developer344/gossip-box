import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Animated, Easing, Keyboard, StyleSheet, Text, TextInput, View } from 'react-native';
import { MAX_SLIP, dropSlip, openBox } from '../../lib/boxes';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { C, F } from '../../lib/theme';
import { useAction } from '../../lib/useAction';
import { BoxStage } from '../BoxStage';
import { Screen, useSmallScreen } from '../Screen';
import { Button, ErrorText, PaperSlip } from '../ui';

/** Before the box is opened: write on a slip of paper and drop it in. */
export function Collect() {
  const { t } = useI18n();
  const { box, isHost } = useCurrentBox();
  const small = useSmallScreen();
  const [text, setText] = useState('');
  const { busy, err, run } = useAction();
  const [bump, setBump] = useState(0);
  const [flying, setFlying] = useState<string | null>(null);
  const [fly] = useState(() => new Animated.Value(0));

  function drop() {
    const slip = text.trim();
    if (!slip) return;
    run('drop', async () => {
      await dropSlip(box.id, slip);
      Keyboard.dismiss(); // the box comes back into view for the slip to land in
      setText('');
      setFlying(slip);
      fly.setValue(0);
      Animated.timing(fly, { toValue: 1, duration: 700, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
        setFlying(null);
        setBump((b) => b + 1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      });
    });
  }

  const open = () =>
    run('open', async () => {
      await openBox(box.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    });

  return (
    <Screen>
      <BoxStage count={box.pending} open={false} bump={bump}>
        {flying && (
          <Animated.View
            pointerEvents="none"
            style={[
              st.flying,
              {
                opacity: fly.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                transform: [
                  { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [180, -20] }) },
                  { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [1, 0.15] }) },
                  { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-8deg'] }) },
                ],
              },
            ]}
          >
            <PaperSlip text={flying.length > 90 ? `${flying.slice(0, 90)}…` : flying} />
          </Animated.View>
        )}
      </BoxStage>

      <View style={[st.paper, { height: small ? 118 : 156 }]}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t('collect.placeholder')}
          placeholderTextColor="#7A6650"
          accessibilityLabel={t('collect.write')}
          multiline
          maxLength={MAX_SLIP}
          style={st.input}
        />
        {text.length > 0 && (
          <Text style={st.counter}>
            {text.length}/{MAX_SLIP}
          </Text>
        )}
      </View>
      <ErrorText>{err}</ErrorText>
      <Button label={t('collect.drop')} onPress={drop} busy={busy === 'drop'} disabled={!text.trim()} />
      {isHost ? (
        <Button
          label={box.pending ? `${t('collect.open')} (${box.pending})` : t('collect.open')}
          kind="host"
          onPress={open}
          busy={busy === 'open'}
          disabled={box.pending === 0}
        />
      ) : (
        <Text style={st.hint}>{t('collect.wait')}</Text>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  flying: { position: 'absolute', width: 230 },
  paper: { backgroundColor: C.paper, borderRadius: 6, transform: [{ rotate: '-0.6deg' }] },
  input: {
    flex: 1,
    padding: 16,
    paddingBottom: 26,
    color: C.paperInk,
    textAlignVertical: 'top',
    fontFamily: F.hand,
    fontSize: 24,
    lineHeight: 28,
  },
  counter: { position: 'absolute', end: 12, bottom: 6, color: '#7A6650', fontSize: 13 },
  hint: { color: C.inkSoft, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
