import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BoxStage } from '../../../../components/BoxStage';
import { PageControls, useSwipe } from '../../../../components/Pager';
import { Screen } from '../../../../components/Screen';
import { SlipLinks } from '../../../../components/box/SlipLinks';
import { ErrorText, FitPaperSlip } from '../../../../components/ui';
import { friendlyError } from '../../../../lib/boxes';
import { useCurrentBox } from '../../../../lib/currentBox';
import { useI18n } from '../../../../lib/i18n';
import { useSafety } from '../../../../lib/safety';
import { slipText, sortCounts } from '../../../../lib/slipText';
import { C } from '../../../../lib/theme';

/** Every slip read out so far, newest first, one at a time. */
export default function Slips() {
  const { t, language } = useI18n();
  const { box } = useCurrentBox();
  const { hidden } = useSafety();
  const slips = box.revealed;
  // Remembers the slip and not just its place, so a new one arriving doesn't swap what you're reading.
  const [at, setAt] = useState<{ id: string; index: number } | null>(null);
  const [err, setErr] = useState('');

  const found = at ? slips.findIndex((s) => s.id === at.id) : 0;
  const index = Math.max(0, Math.min(slips.length - 1, found >= 0 ? found : at!.index));
  const turn = useCallback(
    (by: 1 | -1) => {
      const next = Math.max(0, Math.min(slips.length - 1, index + by));
      setErr('');
      setAt(slips[next] && next > 0 ? { id: slips[next].id, index: next } : null);
    },
    [slips, index],
  );
  const swipe = useSwipe(turn);

  const slip = slips[index];
  if (!slip) {
    return (
      <Screen>
        <BoxStage count={box.pending} open={false} bump={0} />
        <Text style={[st.muted, { textAlign: 'center', marginBottom: 40 }]}>
          {t('slip.empty')}
        </Text>
      </Screen>
    );
  }

  const names = Object.fromEntries(box.members.map((m) => [m.id, m.nickname]));
  const reactions = sortCounts(slip.reactionCounts);
  const top = box.guessing ? sortCounts(slip.guessCounts)[0] : undefined;
  const day =
    slip.revealedAt && new Date(slip.revealedAt).toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <Screen>
      <View style={st.head}>
        <Text style={st.round}>{slip.round === box.round ? t('slip.thisRound') : t('slip.round', { round: slip.round })}</Text>
        {day ? <Text style={st.muted}>{day}</Text> : null}
      </View>
      <View style={{ flex: 1, minHeight: 110 }} {...swipe}>
        <FitPaperSlip text={slipText(slip, hidden, t)} tilt={index % 2 ? 1 : -1} />
      </View>
      {reactions.length > 0 && <Text style={st.reactions}>{reactions.map(([e, n]) => `${e} ${n}`).join('   ')}</Text>}
      {top && (
        <Text style={[st.muted, { textAlign: 'center' }]}>
          {t('guess.most', { name: names[top[0]] ?? t('guess.left'), votes: top[1] })}
        </Text>
      )}
      <ErrorText>{err}</ErrorText>
      <View style={st.links}>
        <SlipLinks slip={slip} onError={(e) => setErr(friendlyError(e))} />
      </View>
      <PageControls page={index} pages={slips.length} onTurn={turn} />
    </Screen>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  round: { color: C.ink, fontSize: 20, fontWeight: '800' },
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21 },
  reactions: { color: C.ink, fontSize: 18, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
});
