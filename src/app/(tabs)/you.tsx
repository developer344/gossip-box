import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LanguageRow } from '../../components/LanguageRow';
import { LegalSheet } from '../../components/LegalSheet';
import { NicknameField } from '../../components/NicknameField';
import { Screen, Title, useSmallScreen } from '../../components/Screen';
import { Row } from '../../components/ui';
import { LegalDocument } from '../../lib/boxes';
import { useI18n } from '../../lib/i18n';
import { useNickname } from '../../lib/nickname';
import { C } from '../../lib/theme';

/** Your nickname, the app's language, what the app is, and where your data goes. */
export default function You() {
  const { t } = useI18n();
  const small = useSmallScreen();
  const [nick, setNick] = useNickname();
  const [reading, setReading] = useState<LegalDocument | null>(null);

  return (
    <Screen top>
      <Title>{t('nav.you')}</Title>
      <NicknameField value={nick} onChange={setNick} />
      {!small && <Text style={st.hint}>{t('nickname.hint')}</Text>}
      <View>
        <LanguageRow />
        <Row label={t('nav.about')} onPress={() => router.push('/about')} />
        <Row label={t('nav.privacy')} onPress={() => router.push('/privacy')} />
        <Row label={t('you.policy')} onPress={() => setReading('privacy')} />
        <Row label={t('you.terms')} onPress={() => setReading('terms')} />
      </View>
      <LegalSheet document={reading} onClose={() => setReading(null)} />
    </Screen>
  );
}

const st = StyleSheet.create({ hint: { color: C.inkSoft, fontSize: 15, lineHeight: 21 } });
