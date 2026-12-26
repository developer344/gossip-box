import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { useI18n } from '../lib/i18n';
import { holdInvite } from '../lib/invite';
import { C } from '../lib/theme';

/**
 * Where invite links land. The Join tab takes it from there, since it asks for a nickname.
 * In the app the invite is in gossipbox://join?c=… and on the web it is after the #, which browsers never send.
 */
export default function Join() {
  const { t } = useI18n();
  const { c } = useLocalSearchParams<{ c?: string }>();
  const [invite] = useState(() => (Platform.OS === 'web' ? window.location.hash.slice(1) : (c ?? '')));
  const [ready, setReady] = useState(false);

  // Only Android has an app to open so far.
  if (Platform.OS === 'web' && invite && !ready && /Android/i.test(navigator.userAgent)) {
    return (
      <View style={st.page}>
        <Text style={st.title}>{t('link.title')}</Text>
        <Button label={t('link.browser')} onPress={() => setReady(true)} />
        <Button
          label={t('link.app')}
          kind="ghost"
          onPress={() => {
            window.location.href = `gossipbox://join?c=${encodeURIComponent(invite)}`;
          }}
        />
        <Text style={st.text}>{t('link.hint')}</Text>
      </View>
    );
  }
  return <Hold invite={invite} />;
}

function Hold({ invite }: { invite: string }) {
  useEffect(() => holdInvite(invite), [invite]);
  return <Redirect href="/enter" />;
}

const st = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', padding: 28, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' },
  title: { color: C.ink, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  text: { color: C.inkSoft, fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
