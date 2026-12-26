import { Caveat_400Regular, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { LocaleProvider, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TermsGate } from '../components/TermsGate';
import { useConnection } from '../lib/boxes';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Caveat_400Regular, Caveat_700Bold });
  const conn = useConnection();
  const { t, ready, rtl } = useI18n();
  const direction = rtl ? 'rtl' : 'ltr';

  let body: React.ReactNode;
  if (!conn.everConnected || !fontsLoaded || !ready) {
    body = (
      <Centered>
        <ActivityIndicator color={C.accent} size="large" />
        {conn.slow && !conn.everConnected && (
          <>
            <Text style={st.title}>{t('start.looking')}</Text>
            <Text style={st.text}>
              {process.env.EXPO_PUBLIC_SERVER_URL
                ? t('start.internet')
                : // Only developers get to see this one.
                  `Trying ${conn.url}. Make sure "npm run server" is running on your computer and this phone is on the same Wi-Fi. It keeps trying by itself.`}
            </Text>
          </>
        )}
      </Centered>
    );
  } else {
    body = (
      <>
        <TermsGate date={conn.termsDate} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.bg },
            headerTintColor: C.ink,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: C.bg },
            headerBackTitle: t('nav.boxes'),
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="join" options={{ headerShown: false }} />
          <Stack.Screen name="about" options={{ title: t('nav.about'), headerBackTitle: t('nav.back') }} />
          <Stack.Screen name="privacy" options={{ title: t('nav.privacy'), headerBackTitle: t('nav.back') }} />
          <Stack.Screen name="scan" options={{ title: t('nav.scan'), headerBackTitle: t('nav.back') }} />
          <Stack.Screen name="box/[id]/invite" options={{ title: t('nav.invite'), headerBackTitle: t('nav.back') }} />
          <Stack.Screen name="box/[id]/report" options={{ title: t('nav.report'), headerBackTitle: t('nav.back') }} />
          <Stack.Screen name="box/[id]/(tabs)" options={{ title: '' }} />
        </Stack>
      </>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {/* The whole app turns around for right-to-left languages: phones follow `direction`, browsers `dir`. */}
      <View style={{ flex: 1, backgroundColor: C.bg, direction }} {...(Platform.OS === 'web' && { dir: direction })}>
        <LocaleProvider direction={direction}>{body}</LocaleProvider>
        {conn.everConnected && !conn.connected && <Reconnecting />}
      </View>
    </SafeAreaProvider>
  );
}

function Reconnecting() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={[st.banner, { top: insets.top + 6 }]} pointerEvents="none">
      <Text style={st.bannerText}>{t('start.reconnecting')}</Text>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View style={st.center}>{children}</View>;
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  title: { color: C.ink, fontSize: 24, fontWeight: '800' },
  text: { color: C.inkSoft, fontSize: 16, textAlign: 'center', lineHeight: 23 },
  banner: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: C.gold,
    borderRadius: 99,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bannerText: { color: '#2B1B12', fontWeight: '700', fontSize: 14 },
});
