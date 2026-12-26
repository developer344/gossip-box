import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { joinBox } from '../../lib/boxes';
import { formatInvite } from '../../lib/crypto';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { getNickname } from '../../lib/local';
import { C } from '../../lib/theme';
import { useAction } from '../../lib/useAction';
import { NicknameField } from '../NicknameField';
import { Screen, Title } from '../Screen';
import { Button, ErrorText, Field } from '../ui';
import { LeaveRow } from './LeaveRow';

/** Shown for a box you're not in, or that this phone has no key for. */
export function JoinHere() {
  const { t } = useI18n();
  const { box } = useCurrentBox();
  const [nick, setNick] = useState('');
  const [code, setCode] = useState('');
  const { busy, err, run } = useAction();
  useEffect(() => {
    getNickname().then(setNick);
  }, []);
  const shut = box.locked && !box.isMember;
  const invite = box.secret ? formatInvite({ code: box.code, secret: box.secret }) : code;
  return (
    <Screen bottom>
      <Title>{t('joinHere.title', { name: box.name })}</Title>
      {shut ? (
        <Text style={st.text}>{t('joinHere.locked')}</Text>
      ) : (
        <>
          <NicknameField value={nick} onChange={setNick} />
          {!box.secret && (
            <>
              <Text style={st.text}>
                {t('joinHere.key')}
              </Text>
              <Field
                value={code}
                onChangeText={setCode}
                placeholder={t('enter.code')}
                autoCapitalize="characters"
                autoCorrect={false}
              />
            </>
          )}
          <Button
            label={t('enter.join')}
            busy={busy === 'join'}
            disabled={!nick.trim() || !invite.trim()}
            onPress={() => run('join', () => joinBox(invite, nick.trim()))}
          />
        </>
      )}
      <ErrorText>{err}</ErrorText>
      {box.isMember && (
        <View>
          <LeaveRow />
        </View>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({ text: { color: C.inkSoft, fontSize: 16, lineHeight: 23 } });
