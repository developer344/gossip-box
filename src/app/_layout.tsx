import { Caveat_400Regular, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useConnection } from '../lib/boxes';
import { C } from '../lib/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Caveat_400Regular, Caveat_700Bold });
  const conn = useConnection();

  let body: React.ReactNode;
  if (!conn.everConnected || !fontsLoaded) {
    body = (
      <Centered>
        <ActivityIndicator color={C.accent} size="large" />
        {conn.slow && !conn.everConnected && (
          <>
            <Text style={st.title}>Looking for the server…</Text>
            <Text style={st.text}>
              Trying {conn.url}. Make sure "npm run server" is running on your computer and this phone is on the same
              Wi-Fi. It keeps trying by itself.
            </Text>
          </>
        )}
      </Centered>
    );
  } else {
    body = (
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.ink,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
          headerBackTitle: 'Boxes',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="box/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="box/[id]/settings" options={{ title: 'Box settings', headerBackTitle: 'Back' }} />
      </Stack>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {body}
        {conn.everConnected && !conn.connected && (
          <View style={st.banner} pointerEvents="none">
            <Text style={st.bannerText}>Reconnecting to the server…</Text>
          </View>
        )}
      </View>
    </SafeAreaProvider>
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
    bottom: 34,
    alignSelf: 'center',
    backgroundColor: C.gold,
    borderRadius: 99,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  bannerText: { color: '#2B1B12', fontWeight: '700', fontSize: 14 },
});
