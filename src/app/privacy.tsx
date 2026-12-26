import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LegalSheet } from '../components/LegalSheet';
import { Screen, useSmallScreen } from '../components/Screen';
import { Button, ErrorText } from '../components/ui';
import { deleteMyData, friendlyError } from '../lib/boxes';
import { confirm } from '../lib/confirm';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';

/** What happens to your data, the full policy, and a way to delete everything. */
export default function Privacy() {
  const { t } = useI18n();
  const small = useSmallScreen();
  const text = [st.text, small && st.smallText];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [reading, setReading] = useState(false);

  async function erase() {
    const ok = await confirm(
      t('privacy.confirmTitle'),
      t('privacy.confirmText'),
      t('privacy.delete'),
      true,
    );
    if (!ok) return;
    setBusy(true);
    setErr('');
    try {
      await deleteMyData();
      router.dismissTo('/');
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen bottom>
      <Text style={text}>{`• ${t('privacy.slips')}`}</Text>
      <Text style={text}>{`• ${t('privacy.server')}`}</Text>
      <Text style={text}>{`• ${t('privacy.ads')}`}</Text>
      <Text style={text}>{`• ${t('privacy.unused')}`}</Text>
      <Button label={t('privacy.read')} kind="ghost" onPress={() => setReading(true)} />
      <View style={{ flex: 1 }} />
      <Text style={text}>{t('privacy.deleteHint')}</Text>
      <Button label={t('privacy.delete')} kind="danger" onPress={erase} busy={busy} />
      <ErrorText>{err}</ErrorText>
      <LegalSheet document={reading ? 'privacy' : null} onClose={() => setReading(false)} />
    </Screen>
  );
}

const st = StyleSheet.create({
  text: { color: C.inkSoft, fontSize: 16, lineHeight: 22 },
  smallText: { fontSize: 14, lineHeight: 19 },
});
