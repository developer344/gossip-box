import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { REACTIONS, Slip, closeBox, friendlyError, pullSlip, react } from '../../lib/boxes';
import { confirm } from '../../lib/confirm';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { useSafety } from '../../lib/safety';
import { slipText } from '../../lib/slipText';
import { C } from '../../lib/theme';
import { useAction } from '../../lib/useAction';
import { BoxStage } from '../BoxStage';
import { Screen, useSmallScreen } from '../Screen';
import { Button, ErrorText, FitPaperSlip, HandLine, TextLink } from '../ui';
import { Guess } from './Guess';
import { SlipLinks } from './SlipLinks';

/** The box is open: everyone looks at the same slip, and the host pulls the next one. */
export function Reveal() {
  const { t } = useI18n();
  const { box, isHost } = useCurrentBox();
  const slip = box.currentSlip;
  const small = useSmallScreen();
  const { hidden } = useSafety();
  const { busy, err, setErr, run } = useAction();
  const [unfold] = useState(() => new Animated.Value(0));

  const slipId = slip?.id;
  useEffect(() => {
    if (!slipId) return;
    unfold.setValue(0);
    Animated.spring(unfold, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  }, [slipId, unfold]);

  async function close() {
    const left = box.pending;
    const ok = await confirm(
      t('reveal.closeTitle'),
      left > 0
        ? t('reveal.closeLeft', { count: left })
        : t('reveal.closeEmpty'),
      t('reveal.closeOk'),
    );
    if (ok) run('close', () => closeBox(box.id));
  }

  return (
    <Screen>
      <View style={st.head}>
        <HandLine size={34} color={C.gold}>{t('reveal.open')}</HandLine>
        <Text style={st.muted}>
          {t('reveal.left', { count: box.pending })}
        </Text>
      </View>

      {slip ? (
        <Animated.View
          style={{
            flex: 1,
            minHeight: 110,
            opacity: unfold.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: unfold.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) },
              { scaleY: unfold.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }) },
              { rotate: unfold.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '0deg'] }) },
            ],
          }}
        >
          <FitPaperSlip text={slipText(slip, hidden, t)} />
        </Animated.View>
      ) : (
        <>
          <BoxStage count={box.pending} open bump={0} />
          <Text style={[st.muted, { textAlign: 'center' }]}>
            {isHost ? t('reveal.pullFirst') : t('reveal.hostReaching')}
          </Text>
        </>
      )}

      {slip && <Reactions boxId={box.id} slip={slip} />}
      {slip && box.guessing && <Guess slip={slip} />}
      <ErrorText>{err}</ErrorText>
      {isHost && (
        <Button
          label={box.pending > 0 ? t(slip ? 'reveal.pullNext' : 'reveal.pull') : t('reveal.empty')}
          kind="host"
          onPress={() => run('pull', () => pullSlip(box.id))}
          busy={busy === 'pull'}
          disabled={box.pending === 0}
        />
      )}
      {(slip || isHost) && (
        <View style={[st.links, small && st.tightLinks]}>
          {slip && <SlipLinks slip={slip} tight={small} onError={(e) => setErr(friendlyError(e))} />}
          {isHost && <TextLink label={t('reveal.close')} onPress={close} tight={small} disabled={busy === 'close'} />}
        </View>
      )}
    </Screen>
  );
}

function Reactions({ boxId, slip }: { boxId: string; slip: Slip }) {
  const { t } = useI18n();
  const mine = slip.myReaction;
  return (
    <View style={st.reactions}>
      {REACTIONS.map((e) => (
        <Pressable
          key={e}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            react(boxId, slip.id, mine === e ? null : e).catch(() => {});
          }}
          style={[st.reaction, mine === e && st.reactionOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: mine === e }}
          accessibilityLabel={t('reveal.react', { emoji: e })}
        >
          <Text style={st.emoji} maxFontSizeMultiplier={1.1}>
            {e}
          </Text>
          {slip.reactionCounts[e] ? (
            <Text style={st.count} maxFontSizeMultiplier={1.1}>
              {slip.reactionCounts[e]}
            </Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21 },
  reactions: { flexDirection: 'row', gap: 6 },
  reaction: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: C.bgRaised,
  },
  reactionOn: { borderColor: C.accent, backgroundColor: '#3B1630' },
  emoji: { fontSize: 21 },
  count: { color: C.ink, fontWeight: '700', fontSize: 13 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14 },
  tightLinks: { flexWrap: 'nowrap', columnGap: 8 },
});
