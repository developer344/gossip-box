import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Card, ErrorText, Field } from '../../../components/ui';
import {
  Box,
  Member,
  changeNickname,
  clearReadSlips,
  deleteBox,
  friendlyError,
  leaveBox,
  makeHost,
  newJoinCode,
  removeMember,
  uid,
  updateBox,
  useBox,
} from '../../../lib/boxes';
import { confirm } from '../../../lib/confirm';
import { forgetBox } from '../../../lib/local';
import { C } from '../../../lib/theme';

/*
 Settings for one box. The host sees everything; people who joined see
 their nickname, who's in the box, and a way to leave.
*/

export default function BoxSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { box, loading, error } = useBox(String(id));
  const me = uid();

  if (loading && !box) {
    return (
      <View style={st.center}>
        <ActivityIndicator color={C.accent} size="large" />
      </View>
    );
  }
  if (!box || !box.isMember) {
    return (
      <View style={st.center}>
        <Text style={st.muted}>{!box ? (error ?? 'This box no longer exists.') : "You're no longer in this box."}</Text>
        <Button label="Back to my boxes" kind="ghost" onPress={() => router.dismissTo('/')} />
      </View>
    );
  }

  const isHost = box.hostId === me;
  return (
    <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
      {isHost && <NameCard box={box} />}
      <NicknameCard box={box} me={me} />
      {isHost && <JoiningCard box={box} />}
      <PeopleCard box={box} me={me} isHost={isHost} />
      {isHost && <GameCard box={box} />}
      {isHost ? <DeleteCard box={box} /> : <LeaveCard box={box} />}
    </ScrollView>
  );
}

/** Runs one server request at a time for a card, remembering which one is busy and any error. */
function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  async function run(key: string, action: () => Promise<unknown>): Promise<boolean> {
    setBusy(key);
    setErr('');
    try {
      await action();
      return true;
    } catch (e) {
      setErr(friendlyError(e));
      return false;
    } finally {
      setBusy(null);
    }
  }
  return { busy, err, run };
}

/** A text setting with its own Save button. */
function TextSetting({
  title,
  hint,
  current,
  maxLength,
  placeholder,
  saveLabel,
  onSave,
}: {
  title: string;
  hint?: string;
  current: string;
  maxLength: number;
  placeholder: string;
  saveLabel: string;
  onSave: (value: string) => Promise<unknown>;
}) {
  const [value, setValue] = useState(current);
  const { busy, err, run } = useAction();
  const next = value.trim();
  const changed = next.length > 0 && next !== current;
  const save = () => {
    if (changed) run('save', () => onSave(next));
  };
  return (
    <Card>
      <Text style={st.title}>{title}</Text>
      {hint && <Text style={st.hint}>{hint}</Text>}
      <Field
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        maxLength={maxLength}
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <Button label={saveLabel} kind="ghost" onPress={save} disabled={!changed} busy={busy === 'save'} />
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

function NameCard({ box }: { box: Box }) {
  return (
    <TextSetting
      key={box.name} // start fresh when the saved name changes
      title="Box name"
      current={box.name}
      maxLength={40}
      placeholder="e.g. Flat 3B"
      saveLabel="Save name"
      onSave={(name) => updateBox(box.id, { name })}
    />
  );
}

function NicknameCard({ box, me }: { box: Box; me: string }) {
  const mine = box.members.find((m) => m.id === me)?.nickname ?? '';
  return (
    <TextSetting
      key={mine}
      title="Your nickname"
      hint="How people in this box see you."
      current={mine}
      maxLength={24}
      placeholder="e.g. Lola"
      saveLabel="Save nickname"
      onSave={(nickname) => changeNickname(box.id, nickname)}
    />
  );
}

function SwitchRow({
  label,
  hint,
  value,
  busy,
  onChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  busy: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={st.switchRow}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={st.label}>{label}</Text>
        <Text style={st.hint}>{hint}</Text>
      </View>
      {busy ? (
        <ActivityIndicator color={C.accent} />
      ) : (
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: C.line, true: C.accent }}
          thumbColor={C.ink}
          accessibilityLabel={label}
        />
      )}
    </View>
  );
}

function JoiningCard({ box }: { box: Box }) {
  const { busy, err, run } = useAction();
  async function rotateCode() {
    const ok = await confirm(
      'Make a new code?',
      `The code ${box.code} stops working. People already in the box stay in.`,
      'Make new code',
    );
    if (ok) run('code', () => newJoinCode(box.id));
  }
  return (
    <Card>
      <Text style={st.title}>Joining</Text>
      <View style={st.codeRow}>
        <Text style={st.hint}>Join code</Text>
        <Text style={st.code}>{box.code}</Text>
      </View>
      <SwitchRow
        label="Lock the box"
        hint="Nobody new can join with the code. People already in stay."
        value={box.locked}
        busy={busy === 'lock'}
        onChange={(locked) => run('lock', () => updateBox(box.id, { locked }))}
      />
      <Button label="Make a new code" kind="ghost" onPress={rotateCode} busy={busy === 'code'} />
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

function PeopleCard({ box, me, isHost }: { box: Box; me: string; isHost: boolean }) {
  const { busy, err, run } = useAction();
  const people = [...box.members].sort(
    (a, b) => Number(b.id === box.hostId) - Number(a.id === box.hostId) || a.nickname.localeCompare(b.nickname),
  );

  async function handOver(m: Member) {
    const ok = await confirm(
      `Make ${m.nickname} the host?`,
      `${m.nickname} will open the box, pull the slips and change these settings. You become a regular member and can't undo this yourself.`,
      'Make host',
    );
    if (ok) run(`host:${m.id}`, () => makeHost(box.id, m.id));
  }

  async function remove(m: Member) {
    const ok = await confirm(
      `Remove ${m.nickname}?`,
      `${m.nickname} is taken out of the box straight away. Slips never record who wrote them, so any they dropped stay in. They can join again with the code unless you lock the box or make a new code.`,
      'Remove',
      true,
    );
    if (ok) run(`kick:${m.id}`, () => removeMember(box.id, m.id));
  }

  return (
    <Card>
      <Text style={st.title}>People ({people.length})</Text>
      {people.map((m) => {
        const tags = [m.id === box.hostId && 'host', m.id === me && 'you'].filter(Boolean).join(' · ');
        return (
          <View key={m.id} style={st.person}>
            <View style={{ flex: 1 }}>
              <Text style={st.personName} numberOfLines={1}>
                {m.nickname}
              </Text>
              {tags ? <Text style={st.hint}>{tags}</Text> : null}
            </View>
            {isHost && m.id !== me && (
              <View style={st.pills}>
                <Pill label="Make host" busy={busy === `host:${m.id}`} onPress={() => handOver(m)} />
                <Pill label="Remove" danger busy={busy === `kick:${m.id}`} onPress={() => remove(m)} />
              </View>
            )}
          </View>
        );
      })}
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

function Pill({ label, danger, busy, onPress }: { label: string; danger?: boolean; busy: boolean; onPress: () => void }) {
  const color = danger ? C.danger : C.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      style={({ pressed }) => [st.pill, { borderColor: danger ? C.danger : C.line, opacity: pressed ? 0.7 : 1 }]}
    >
      {busy ? <ActivityIndicator color={color} size="small" /> : <Text style={[st.pillText, { color }]}>{label}</Text>}
    </Pressable>
  );
}

function GameCard({ box }: { box: Box }) {
  const { busy, err, run } = useAction();
  const read = box.revealed.length;
  async function clear() {
    const ok = await confirm(
      'Clear read slips?',
      `All ${read} read ${read === 1 ? 'slip is' : 'slips are'} deleted for everyone, with their reactions and guesses. Slips still folded in the box are kept.`,
      'Clear them',
      true,
    );
    if (ok) run('clear', () => clearReadSlips(box.id));
  }
  return (
    <Card>
      <Text style={st.title}>Game</Text>
      <SwitchRow
        label="Guessing"
        hint="During the reveal, people guess who wrote each slip. Nobody ever finds out for sure."
        value={box.guessing}
        busy={busy === 'guessing'}
        onChange={(guessing) => run('guessing', () => updateBox(box.id, { guessing }))}
      />
      <Button
        label={read ? `Clear read slips (${read})` : 'No read slips to clear'}
        kind="danger"
        onPress={clear}
        disabled={read === 0}
        busy={busy === 'clear'}
      />
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

function DeleteCard({ box }: { box: Box }) {
  const { busy, err, run } = useAction();
  async function remove() {
    const ok = await confirm(
      'Delete this box?',
      `"${box.name}" and every slip in it are deleted for everyone. This can't be undone.`,
      'Delete box',
      true,
    );
    if (!ok) return;
    if (await run('delete', () => deleteBox(box.id))) {
      await forgetBox(box.id);
      router.dismissTo('/');
    }
  }
  return (
    <Card style={{ borderColor: C.danger }}>
      <Button label="Delete this box" kind="danger" onPress={remove} busy={busy === 'delete'} />
      <Text style={st.hint}>The host can't leave their own box. To leave, make someone else the host first.</Text>
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

function LeaveCard({ box }: { box: Box }) {
  const { busy, err, run } = useAction();
  async function leave() {
    const ok = await confirm('Leave this box?', 'You can join again later with the code.', 'Leave', true);
    if (!ok) return;
    if (await run('leave', () => leaveBox(box.id))) {
      await forgetBox(box.id);
      router.dismissTo('/');
    }
  }
  return (
    <Card>
      <Button label="Leave this box" kind="danger" onPress={leave} busy={busy === 'leave'} />
      <ErrorText>{err}</ErrorText>
    </Card>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  page: { padding: 20, gap: 16, paddingBottom: 80, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { color: C.ink, fontSize: 19, fontWeight: '800' },
  label: { color: C.ink, fontSize: 16, fontWeight: '700' },
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  hint: { color: C.inkFaint, fontSize: 14, lineHeight: 19 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  code: { color: C.gold, fontSize: 22, fontWeight: '800', letterSpacing: 4 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  personName: { color: C.ink, fontSize: 16, fontWeight: '600' },
  pills: { flexDirection: 'row', gap: 8 },
  pill: {
    minHeight: 36,
    minWidth: 72,
    paddingHorizontal: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontSize: 14, fontWeight: '700' },
});
