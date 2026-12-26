import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { NicknameField } from '../../components/NicknameField';
import { Screen, Title } from '../../components/Screen';
import { Button, ErrorText, Field, Label } from '../../components/ui';
import { joinBox, useConnection } from '../../lib/boxes';
import { formatInvite, parseInvite } from '../../lib/crypto';
import { enterBox } from '../../lib/enterBox';
import { useI18n } from '../../lib/i18n';
import { useWaitingInvite } from '../../lib/invite';
import { useNickname } from '../../lib/nickname';
import { useAction } from '../../lib/useAction';

/** Join a box. Invite links and scanned codes end up here too, because joining needs a nickname. */
export default function Enter() {
  const { t } = useI18n();
  const [nick, setNick] = useNickname();
  const [code, setCode] = useState('');
  const { busy, err, setErr, run } = useAction();

  // An invite that was scanned or opened as a link fills in the code.
  const invite = useWaitingInvite();
  const [seenInvite, setSeenInvite] = useState<typeof invite>(null);
  if (invite && invite !== seenInvite) {
    const parsed = parseInvite(invite.text);
    setSeenInvite(invite);
    setCode(parsed ? formatInvite(parsed) : '');
    setErr(parsed ? '' : t('enter.badInvite'));
  }

  // "Delete my data" makes this phone somebody new, so start with an empty form.
  const { userId } = useConnection();
  const [seenUser, setSeenUser] = useState(userId);
  if (userId !== seenUser) {
    setSeenUser(userId);
    if (seenUser) setCode('');
  }

  function join() {
    const nickname = nick.trim();
    if (!nickname) return setErr(t('nickname.needed'));
    run('join', async () => {
      const box = await joinBox(code, nickname);
      setCode('');
      await enterBox(box);
    });
  }

  return (
    <Screen top>
      <Title>{t('enter.title')}</Title>
      <NicknameField value={nick} onChange={setNick} />
      <View style={{ gap: 6 }}>
        <Label>{t('enter.code')}</Label>
        <Field
          value={code}
          onChangeText={(t) => setCode(t.toUpperCase())}
          placeholder={t('enter.paste')}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel={t('enter.code')}
        />
      </View>
      <ErrorText>{err}</ErrorText>
      <Button label={t('enter.join')} onPress={join} busy={busy === 'join'} disabled={!code.trim()} />
      <Button label={t('enter.scan')} kind="ghost" onPress={() => router.push('/scan')} />
    </Screen>
  );
}
