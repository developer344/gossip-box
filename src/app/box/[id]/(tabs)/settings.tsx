import { useState } from 'react';
import { Platform, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Screen, useSmallScreen } from '../../../../components/Screen';
import { LeaveRow } from '../../../../components/box/LeaveRow';
import { ErrorText, Row, TextLink } from '../../../../components/ui';
import { changeNickname, clearReadSlips, newJoinCode, updateBox } from '../../../../lib/boxes';
import { confirm } from '../../../../lib/confirm';
import { useCurrentBox } from '../../../../lib/currentBox';
import { useI18n } from '../../../../lib/i18n';
import { C } from '../../../../lib/theme';
import { useAction } from '../../../../lib/useAction';

/** Settings for one box. The host sees everything; people who joined see their nickname and a way to leave. */
export default function BoxSettings() {
  const { t } = useI18n();
  const { box, me, isHost } = useCurrentBox();
  const { busy, err, run } = useAction();
  const small = useSmallScreen();
  const mine = box.members.find((m) => m.id === me)?.nickname ?? '';
  const read = box.revealed.length;

  async function rotateCode() {
    const ok = await confirm(
      t('settings.newCodeTitle'),
      t('settings.newCodeText'),
      t('settings.newCodeOk'),
    );
    if (ok) run('code', () => newJoinCode(box.id));
  }

  async function clear() {
    const ok = await confirm(
      t('settings.clearTitle'),
      t('settings.clearText', { count: read }),
      t('settings.clearOk'),
      true,
    );
    if (ok) run('clear', () => clearReadSlips(box.id));
  }

  return (
    <Screen style={{ gap: 0 }}>
      {isHost && (
        <EditRow
          key={`box ${box.name}`} // start fresh when the saved name changes
          label={t('new.name')}
          current={box.name}
          maxLength={40}
          onSave={(name) => run('name', () => updateBox(box.id, { name }))}
        />
      )}
      <EditRow
        key={`me ${mine}`}
        label={t('nickname.label')}
        current={mine}
        maxLength={24}
        onSave={(nickname) => run('nickname', () => changeNickname(box.id, nickname))}
      />
      {isHost && (
        <>
          <SwitchRow
            label={t('settings.lock')}
            hint={small ? undefined : t('settings.lockHint')}
            value={box.locked}
            busy={busy === 'lock'}
            onChange={(locked) => run('lock', () => updateBox(box.id, { locked }))}
          />
          <SwitchRow
            label={t('settings.guess')}
            hint={small ? undefined : t('settings.guessHint')}
            value={box.guessing}
            busy={busy === 'guessing'}
            onChange={(guessing) => run('guessing', () => updateBox(box.id, { guessing }))}
          />
          <Row label={t('settings.newCode')} onPress={rotateCode} busy={busy === 'code'} />
          <Row label={read ? `${t('settings.clear')} (${read})` : t('settings.clear')} danger onPress={clear} disabled={read === 0} busy={busy === 'clear'} />
        </>
      )}
      <LeaveRow />
      <View style={{ marginTop: 10 }}>
        <ErrorText>{err}</ErrorText>
      </View>
    </Screen>
  );
}

/** A name you change right in the list. Save appears once it's different. */
function EditRow({ label, current, maxLength, onSave }: {
  label: string;
  current: string;
  maxLength: number;
  onSave: (value: string) => Promise<unknown>;
}) {
  const { t } = useI18n();
  const [value, setValue] = useState(current);
  const next = value.trim();
  const changed = next.length > 0 && next !== current;
  const save = () => {
    if (changed) onSave(next);
  };
  return (
    <View style={st.edit}>
      <Text style={st.label}>{label}</Text>
      <View style={st.editLine}>
        <TextInput
          value={value}
          onChangeText={setValue}
          maxLength={maxLength}
          returnKeyType="done"
          onSubmitEditing={save}
          accessibilityLabel={label}
          style={st.input}
        />
        {changed && <TextLink label={t('action.save')} onPress={save} />}
      </View>
    </View>
  );
}

function SwitchRow({ label, hint, value, busy, onChange }: {
  label: string;
  hint?: string;
  value: boolean;
  busy: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Row label={label} hint={hint} busy={busy}>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: C.line, true: C.accent }}
        thumbColor={C.ink}
        {...(Platform.OS === 'web' && { activeThumbColor: C.ink })} // browsers have a separate color for "on"
        accessibilityLabel={label}
      />
    </Row>
  );
}

const st = StyleSheet.create({
  edit: { borderBottomWidth: 1, borderBottomColor: C.line, paddingTop: 4 },
  editLine: { flexDirection: 'row', alignItems: 'center' },
  label: { color: C.inkSoft, fontSize: 14, lineHeight: 17, fontWeight: '600' },
  input: { flex: 1, minWidth: 0, minHeight: 44, color: C.ink, fontSize: 18, fontWeight: '600', paddingVertical: 6, paddingHorizontal: 0 },
});
