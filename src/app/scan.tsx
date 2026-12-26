import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { Button } from '../components/ui';
import { parseInvite } from '../lib/crypto';
import { useI18n } from '../lib/i18n';
import { holdInvite } from '../lib/invite';
import { prepareScanner } from '../lib/scanner';
import { C } from '../lib/theme';

prepareScanner();

/** Scan the QR code on a friend's phone. */
export default function Scan() {
  const { t } = useI18n();
  const [permission, askPermission] = useCameraPermissions();
  const [wrong, setWrong] = useState(false);
  const [refused, setRefused] = useState(false); // browsers don't say that asking again is pointless
  const done = useRef(false);

  function onScanned(data: string) {
    if (done.current) return;
    if (!parseInvite(data)) return setWrong(true);
    done.current = true;
    holdInvite(data);
    router.dismissTo('/enter');
  }

  if (!permission) return <View style={st.center} />;
  if (!permission.granted) {
    return (
      <View style={st.center}>
        <Text style={st.text}>{t('scan.why')}</Text>
        {refused && (
          <Text style={st.text}>
            {t('scan.blocked')}
          </Text>
        )}
        {Platform.OS === 'web' || permission.canAskAgain ? (
          <Button
            label={t('scan.allow')}
            onPress={async () => {
              const { granted } = await askPermission();
              setRefused(Platform.OS === 'web' && !granted);
            }}
          />
        ) : (
          <Button label={t('scan.settings')} onPress={() => Linking.openSettings()} />
        )}
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={({ data }) => onScanned(data)}
      />
      <Text style={[st.text, st.hint]}>{t(wrong ? 'scan.wrong' : 'scan.point')}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  text: { color: C.ink, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  hint: { padding: 24, paddingBottom: 48 },
});
