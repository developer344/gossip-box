import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BoxStage } from '../../components/BoxStage';
import { NicknameField } from '../../components/NicknameField';
import { Screen, Title } from '../../components/Screen';
import { Button, ErrorText, Field, Label } from '../../components/ui';
import { createBox } from '../../lib/boxes';
import { enterBox } from '../../lib/enterBox';
import { useI18n } from '../../lib/i18n';
import { useNickname } from '../../lib/nickname';
import { C } from '../../lib/theme';
import { useAction } from '../../lib/useAction';

/** Start a box of your own. Its name appears on the sticker as you type. */
export default function NewBox() {
  const { t } = useI18n();
  const [nick, setNick] = useNickname();
  const [name, setName] = useState('');
  const { busy, err, setErr, run } = useAction();

  function create() {
    const nickname = nick.trim();
    if (!nickname) return setErr(t('nickname.needed'));
    run('create', async () => {
      const box = await createBox(name.trim() || 'The Gossip Box', nickname);
      setName('');
      await enterBox(box);
    });
  }

  return (
    <Screen top>
      <Title>{t('new.title')}</Title>
      <BoxStage count={0} open={false} bump={0} caption={name.trim() || 'shh…'} />
      <View style={{ gap: 6 }}>
        <Label>{t('new.name')}</Label>
        <Field value={name} onChangeText={setName} placeholder={t('new.example')} maxLength={40} accessibilityLabel={t('new.name')} />
      </View>
      <NicknameField value={nick} onChange={setNick} />
      <Text style={st.hint}>{t('new.hint')}</Text>
      <ErrorText>{err}</ErrorText>
      <Button label={t('new.create')} onPress={create} busy={busy === 'create'} />
    </Screen>
  );
}

const st = StyleSheet.create({ hint: { color: C.inkSoft, fontSize: 15, lineHeight: 21 } });
