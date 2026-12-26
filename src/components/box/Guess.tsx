import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Slip, guess } from '../../lib/boxes';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { sortCounts } from '../../lib/slipText';
import { C } from '../../lib/theme';
import { PagedGrid } from '../Pager';
import { Sheet } from '../Sheet';
import { Button } from '../ui';

const ROW = 48;
const GAP = 8;

/** "Who wrote it?": the button shows who most people suspect, and opens the list of names. */
export function Guess({ slip }: { slip: Slip }) {
  const { t } = useI18n();
  const { box } = useCurrentBox();
  const { height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const mine = slip.myGuess;
  const tally = slip.guessCounts;
  const names = Object.fromEntries(box.members.map((m) => [m.id, m.nickname]));
  const top = sortCounts(tally)[0];
  // In a fixed order, so names don't jump around under your finger while others vote.
  const people = [...box.members].sort((a, b) => a.nickname.localeCompare(b.nickname));
  const rows = Math.ceil(people.length / 2);

  return (
    <>
      <Button
        label={top ? t('guess.most', { name: names[top[0]] ?? t('guess.left'), votes: top[1] }) : t('guess.who')}
        kind="ghost"
        onPress={() => setOpen(true)}
      />
      <Sheet title={t('guess.who')} visible={open} onClose={() => setOpen(false)}>
        <Text style={st.hint}>{t('guess.hint')}</Text>
        <View style={{ height: Math.min(rows * (ROW + GAP), height * 0.5) }}>
          <PagedGrid
            items={people}
            keyOf={(m) => m.id}
            columns={2}
            rowHeight={ROW}
            gap={GAP}
            render={(m) => (
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  guess(box.id, slip.id, mine === m.id ? null : m.id).catch(() => {});
                }}
                style={[st.person, mine === m.id && st.on]}
                accessibilityRole="button"
                accessibilityState={{ selected: mine === m.id }}
              >
                <Text style={[st.name, mine === m.id && { color: C.accentInk }]} numberOfLines={1}>
                  {m.nickname}
                </Text>
                {tally[m.id] ? <Text style={st.votes}>{tally[m.id]}</Text> : null}
              </Pressable>
            )}
          />
        </View>
        <Button label={t('action.done')} onPress={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

const st = StyleSheet.create({
  hint: { color: C.inkSoft, fontSize: 15, lineHeight: 21 },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  on: { backgroundColor: '#B3245A', borderColor: C.accent },
  name: { flex: 1, color: C.ink, fontSize: 16, fontWeight: '600' },
  votes: { color: C.gold, fontSize: 16, fontWeight: '800' },
});
