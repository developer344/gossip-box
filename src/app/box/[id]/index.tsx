import * as Haptics from 'expo-haptics';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GossipBoxArt } from '../../../components/GossipBoxArt';
import { Button, Card, ErrorText, Field, PaperSlip } from '../../../components/ui';
import {
  Box,
  MAX_SLIP,
  Member,
  REACTIONS,
  Slip,
  closeBox,
  dropSlip,
  friendlyError,
  guess,
  joinBox,
  openBox,
  pullSlip,
  react,
  removeSlip,
  uid,
  useBox,
} from '../../../lib/boxes';
import { forgetBox, getNickname, saveBox } from '../../../lib/local';
import { C, F } from '../../../lib/theme';

type Tab = 'box' | 'read';

export default function BoxScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const boxId = String(id);
  const me = uid();
  const { box, loading, error } = useBox(boxId);
  const [tab, setTab] = useState<Tab>('box');

  const savedId = box?.id;
  const savedName = box?.name;
  const savedCode = box?.code;
  useEffect(() => {
    if (savedId && savedName !== undefined && savedCode !== undefined) saveBox({ id: savedId, name: savedName, code: savedCode });
  }, [savedId, savedName, savedCode]);

  if (loading && !box) {
    return (
      <View style={st.center}>
        <ActivityIndicator color={C.accent} size="large" />
      </View>
    );
  }
  if (!box) {
    return (
      <View style={st.center}>
        <Text style={st.muted}>{error ?? 'Box not found.'}</Text>
        <Button
          label="Remove from my list"
          kind="ghost"
          onPress={async () => {
            await forgetBox(boxId);
            router.back();
          }}
        />
      </View>
    );
  }

  const isHost = box.hostId === me;
  const share = () =>
    Share.share({ message: `Join "${box.name}" on The Gossip Box with code ${box.code}` }).catch(() => {});

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: box.name,
          headerRight: () => (
            <View style={st.headerRight}>
              <Pressable onPress={share} hitSlop={8} style={st.codeChip} accessibilityLabel={`Share join code ${box.code}`}>
                <Text style={st.codeChipText}>{box.code}</Text>
              </Pressable>
              {box.isMember && (
                <Pressable
                  onPress={() => router.push(`/box/${box.id}/settings`)}
                  hitSlop={8}
                  style={st.gear}
                  accessibilityRole="button"
                  accessibilityLabel="Box settings"
                >
                  <Text style={st.gearText}>{'\u2699\uFE0E'}</Text>
                </Pressable>
              )}
            </View>
          ),
        }}
      />
      {!box.isMember ? (
        <JoinHere box={box} />
      ) : (
        <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
          <View style={st.tabs}>
            <TabBtn label="The box" active={tab === 'box'} onPress={() => setTab('box')} />
            <TabBtn label={`Read slips (${box.revealed.length})`} active={tab === 'read'} onPress={() => setTab('read')} />
          </View>
          <Text style={st.members}>
            {box.members.length} in this box{isHost ? ' · you are the host' : ''}
          </Text>

          {tab === 'box' ? (
            box.status === 'collecting' ? (
              <CollectView box={box} isHost={isHost} onShare={share} />
            ) : (
              <RevealView box={box} isHost={isHost} />
            )
          ) : (
            <ReadList box={box} isHost={isHost} />
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

/* ---------------- collecting: drop slips into the box ---------------- */

function CollectView({ box, isHost, onShare }: { box: Box; isHost: boolean; onShare: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [bump, setBump] = useState(0);
  const [flying, setFlying] = useState<string | null>(null);
  const [fly] = useState(() => new Animated.Value(0));

  async function drop() {
    const t = text.trim();
    if (!t) return;
    setBusy(true);
    setErr('');
    try {
      await dropSlip(box.id, t);
      setText('');
      setFlying(t);
      fly.setValue(0);
      Animated.timing(fly, { toValue: 1, duration: 700, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(
        () => {
          setFlying(null);
          setBump((b) => b + 1);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        },
      );
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  async function open() {
    try {
      await openBox(box.id);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    } catch (e) {
      setErr(friendlyError(e));
    }
  }

  return (
    <View style={{ gap: 18 }}>
      <View style={st.stage}>
        <GossipBoxArt count={box.pending} open={false} bump={bump} />
        {flying && (
          <Animated.View
            pointerEvents="none"
            style={[
              st.flying,
              {
                opacity: fly.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                transform: [
                  { translateY: fly.interpolate({ inputRange: [0, 1], outputRange: [230, 40] }) },
                  { scale: fly.interpolate({ inputRange: [0, 1], outputRange: [1, 0.15] }) },
                  { rotate: fly.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-8deg'] }) },
                ],
              },
            ]}
          >
            <PaperSlip text={flying} />
          </Animated.View>
        )}
      </View>

      <Card>
        <Text style={st.cardTitle}>Write a slip</Text>
        <Field
          value={text}
          onChangeText={setText}
          placeholder="Spill it… nobody will know it was you"
          multiline
          maxLength={MAX_SLIP}
          style={st.slipInput}
        />
        <View style={st.row}>
          <Text style={st.counter}>
            {text.length}/{MAX_SLIP}
          </Text>
          <Button label="Drop it in" onPress={drop} busy={busy} disabled={!text.trim()} style={{ flex: 1 }} />
        </View>
        <ErrorText>{err}</ErrorText>
      </Card>

      {isHost ? (
        <Card style={{ borderColor: C.gold }}>
          <Text style={st.cardTitle}>You're the host</Text>
          <Text style={st.muted}>
            When everyone is together, open the box. Then you pull the slips out one by one and they pop up on
            everyone's phone.
          </Text>
          <Button label={`Open the box (${box.pending})`} kind="host" onPress={open} disabled={box.pending === 0} />
          <Button label="Invite friends" kind="ghost" onPress={onShare} />
        </Card>
      ) : (
        <Text style={[st.muted, { textAlign: 'center' }]}>
          The host opens the box when everyone is together. Until then, nobody can read a thing.
        </Text>
      )}
    </View>
  );
}

/* ---------------- revealing: one slip at a time ---------------- */

function RevealView({ box, isHost }: { box: Box; isHost: boolean }) {
  const slip = box.currentSlip;
  const [busy, setBusy] = useState<'pull' | 'close' | null>(null);
  const [err, setErr] = useState('');
  const [unfold] = useState(() => new Animated.Value(0));

  const slipId = slip?.id;
  useEffect(() => {
    if (!slipId) return;
    unfold.setValue(0);
    Animated.spring(unfold, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }).start();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  }, [slipId, unfold]);

  async function pull() {
    setBusy('pull');
    setErr('');
    try {
      await pullSlip(box.id);
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  function confirmClose() {
    const left = box.pending;
    Alert.alert(
      'Close the box?',
      left > 0
        ? `${left} unread ${left === 1 ? 'slip goes' : 'slips go'} straight into the list. Then a fresh, empty box starts.`
        : 'A fresh, empty box starts for the next round.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close it',
          onPress: async () => {
            setBusy('close');
            try {
              await closeBox(box.id);
            } catch (e) {
              setErr(friendlyError(e));
            } finally {
              setBusy(null);
            }
          },
        },
      ],
    );
  }

  function confirmRemove(s: Slip) {
    Alert.alert('Tear up this slip?', 'It disappears from everyone’s phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Tear it up', style: 'destructive', onPress: () => removeSlip(box.id, s.id).catch((e) => setErr(friendlyError(e))) },
    ]);
  }

  return (
    <View style={{ gap: 18 }}>
      <Text style={st.openBanner}>The box is open!</Text>
      <Text style={[st.muted, { textAlign: 'center', marginTop: -12 }]}>
        {box.pending} {box.pending === 1 ? 'slip' : 'slips'} left inside
      </Text>

      {slip ? (
        <Animated.View
          style={{
            opacity: unfold.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
            transform: [
              { translateY: unfold.interpolate({ inputRange: [0, 1], outputRange: [80, 0] }) },
              { scaleY: unfold.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }) },
              { rotate: unfold.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '-1.5deg'] }) },
            ],
          }}
        >
          <PaperSlip text={slip.text} big />
        </Animated.View>
      ) : (
        <View style={st.stage}>
          <GossipBoxArt count={box.pending} open bump={0} />
          <Text style={[st.muted, { marginTop: 8 }]}>
            {isHost ? 'Pull the first slip when you’re ready.' : 'The host is reaching into the box…'}
          </Text>
        </View>
      )}

      {slip && <Reactions boxId={box.id} slip={slip} />}
      {slip && box.guessing && <Guesses boxId={box.id} slip={slip} members={box.members} />}

      {isHost && (
        <Card style={{ borderColor: C.gold }}>
          <Button
            label={box.pending > 0 ? (slip ? 'Pull the next slip' : 'Pull a slip') : 'The box is empty'}
            kind="host"
            onPress={pull}
            busy={busy === 'pull'}
            disabled={box.pending === 0}
          />
          {slip && <Button label="Tear up this slip" kind="danger" onPress={() => confirmRemove(slip)} />}
          <Button label="Close the box & start fresh" kind="ghost" onPress={confirmClose} busy={busy === 'close'} />
          <ErrorText>{err}</ErrorText>
        </Card>
      )}
    </View>
  );
}

function Reactions({ boxId, slip }: { boxId: string; slip: Slip }) {
  const mine = slip.myReaction;
  const counts = slip.reactionCounts;
  return (
    <View style={st.reactRow}>
      {REACTIONS.map((e) => (
        <Pressable
          key={e}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            react(boxId, slip.id, mine === e ? null : e).catch(() => {});
          }}
          style={[st.reactBtn, mine === e && st.reactOn]}
          accessibilityLabel={`React ${e}`}
        >
          <Text style={st.reactEmoji}>{e}</Text>
          {counts[e] ? <Text style={st.reactCount}>{counts[e]}</Text> : null}
        </Pressable>
      ))}
    </View>
  );
}

function Guesses({ boxId, slip, members }: { boxId: string; slip: Slip; members: Member[] }) {
  const mine = slip.myGuess;
  const tally = slip.guessCounts;
  const sorted = [...members].sort((a, b) => (tally[b.id] ?? 0) - (tally[a.id] ?? 0) || a.nickname.localeCompare(b.nickname));
  return (
    <Card>
      <Text style={st.cardTitle}>Who wrote it?</Text>
      <Text style={st.muted}>Cast your guess. The answer stays a secret forever.</Text>
      <View style={st.chips}>
        {sorted.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              guess(boxId, slip.id, mine === m.id ? null : m.id).catch(() => {});
            }}
            style={[st.chip, mine === m.id && st.chipOn]}
          >
            <Text style={[st.chipText, mine === m.id && { color: C.accentInk }]}>{m.nickname}</Text>
            {tally[m.id] ? (
              <View style={st.chipBadge}>
                <Text style={st.chipBadgeText}>{tally[m.id]}</Text>
              </View>
            ) : null}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

/* ---------------- the full list of read slips ---------------- */

function ReadList({ box, isHost }: { box: Box; isHost: boolean }) {
  const slips = box.revealed;
  const names = useMemo(() => Object.fromEntries(box.members.map((m) => [m.id, m.nickname])), [box.members]);
  const rounds = useMemo(() => {
    const map = new Map<number, Slip[]>();
    slips.forEach((s) => map.set(s.round, [...(map.get(s.round) ?? []), s]));
    return [...map.entries()];
  }, [slips]);

  function confirmRemove(s: Slip) {
    Alert.alert('Tear up this slip?', 'It disappears from everyone’s list.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Tear it up', style: 'destructive', onPress: () => removeSlip(box.id, s.id).catch(() => {}) },
    ]);
  }

  return (
    <View style={{ gap: 22 }}>
      {rounds.length === 0 && (
        <Text style={[st.muted, { textAlign: 'center', marginTop: 30 }]}>
          Nothing has been read out yet. Slips show up here once the host pulls them from the box.
        </Text>
      )}
      {rounds.map(([round, list]) => (
        <View key={round} style={{ gap: 12 }}>
          <Text style={st.roundTitle}>
            {round === box.round ? 'This round' : `Round ${round}`}
            {list[0]?.revealedAt ? ` · ${new Date(list[0].revealedAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}` : ''}
          </Text>
          {list.map((s, i) => {
            const reacts = sortCounts(s.reactionCounts);
            const top = box.guessing ? sortCounts(s.guessCounts)[0] : undefined;
            return (
              <Pressable key={s.id} onLongPress={isHost ? () => confirmRemove(s) : undefined} delayLongPress={400}>
                <PaperSlip text={s.text} tilt={i % 2 ? 1.2 : -1.2} />
                {(reacts.length > 0 || top) && (
                  <Text style={st.slipMeta}>
                    {reacts.map(([e, n]) => `${e} ${n}`).join('   ')}
                    {top ? `${reacts.length ? '   ·   ' : ''}Most guessed: ${names[top[0]] ?? 'someone who left'} (${top[1]})` : ''}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      ))}
      {isHost && slips.length > 0 && <Text style={[st.muted, { textAlign: 'center' }]}>Host tip: long-press a slip to tear it up.</Text>}
    </View>
  );
}

function sortCounts(counts: Record<string, number>): [string, number][] {
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

/* ---------------- opened a box you're not in ---------------- */

function JoinHere({ box }: { box: Box }) {
  const [nick, setNick] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    getNickname().then(setNick);
  }, []);
  return (
    <View style={[st.page, { flex: 1, justifyContent: 'center' }]}>
      <Card>
        <Text style={st.cardTitle}>Join “{box.name}”</Text>
        {box.locked ? (
          <Text style={st.muted}>The host has locked this box, so nobody new can join. Ask them to unlock it.</Text>
        ) : (
          <Field value={nick} onChangeText={setNick} placeholder="Your nickname" maxLength={24} />
        )}
        <Button
          label="Join box"
          busy={busy}
          disabled={box.locked || !nick.trim()}
          onPress={async () => {
            setBusy(true);
            try {
              await joinBox(box.code, nick.trim());
            } catch (e) {
              setErr(friendlyError(e));
            } finally {
              setBusy(false);
            }
          }}
        />
        <ErrorText>{err}</ErrorText>
      </Card>
    </View>
  );
}

function TabBtn({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.tab, active && st.tabOn]}>
      <Text style={[st.tabText, active && { color: C.bg }]}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  page: { padding: 20, gap: 16, paddingBottom: 80, maxWidth: 560, width: '100%', alignSelf: 'center' },
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21 },
  members: { color: C.inkFaint, fontSize: 14, textAlign: 'center', marginTop: -4 },
  tabs: { flexDirection: 'row', backgroundColor: C.bgRaised, borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.ink },
  tabText: { color: C.inkSoft, fontWeight: '700', fontSize: 15 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gear: { minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  gearText: { color: C.inkSoft, fontSize: 24, lineHeight: 28 },
  codeChip: { backgroundColor: C.bgRaised, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, borderWidth: 1, borderColor: C.line },
  codeChipText: { color: C.gold, fontWeight: '800', letterSpacing: 2, fontSize: 14 },
  stage: { alignItems: 'center', paddingTop: 10, minHeight: 230 },
  flying: { position: 'absolute', width: 230, top: 0 },
  cardTitle: { color: C.ink, fontSize: 19, fontWeight: '800' },
  slipInput: { minHeight: 110, textAlignVertical: 'top', fontFamily: F.handLight, fontSize: 22, lineHeight: 26 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  counter: { color: C.inkFaint, fontSize: 13, minWidth: 52 },
  openBanner: { fontFamily: F.hand, fontSize: 44, color: C.gold, textAlign: 'center' },
  reactRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  reactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    minWidth: 48,
    paddingHorizontal: 10,
    borderRadius: 22,
    backgroundColor: C.bgRaised,
    borderWidth: 1.5,
    borderColor: C.line,
    justifyContent: 'center',
  },
  reactOn: { borderColor: C.accent, backgroundColor: '#3B1630' },
  reactEmoji: { fontSize: 22 },
  reactCount: { color: C.ink, fontWeight: '700', fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: C.line,
  },
  chipOn: { backgroundColor: C.accent, borderColor: C.accent },
  chipText: { color: C.ink, fontSize: 15, fontWeight: '600' },
  chipBadge: { backgroundColor: C.gold, borderRadius: 10, minWidth: 20, paddingHorizontal: 5, alignItems: 'center' },
  chipBadgeText: { color: '#2B1B12', fontSize: 12, fontWeight: '800' },
  roundTitle: { color: C.ink, fontSize: 17, fontWeight: '800' },
  slipMeta: { color: C.inkSoft, fontSize: 14, marginTop: 8, marginLeft: 4 },
});
