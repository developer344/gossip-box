import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Screen } from '../../../components/Screen';
import { Button, ErrorText } from '../../../components/ui';
import { friendlyError, inviteLink, useBox } from '../../../lib/boxes';
import { formatInvite } from '../../../lib/crypto';
import { useI18n } from '../../../lib/i18n';
import { shareText } from '../../../lib/share';
import { C } from '../../../lib/theme';

/** Invite friends: a QR code to scan, a link to send, or a long code to type. All three carry the box's secret. */
export default function InviteScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { box } = useBox(String(id));
  const [err, setErr] = useState('');
  const { width } = useWindowDimensions();
  const [space, setSpace] = useState(0);
  const [copied, setCopied] = useState(false);
  if (!box?.isMember || !box.secret) return <View />;

  const invite = { code: box.code, secret: box.secret };
  const long = formatInvite(invite);
  const link = inviteLink(invite);

  return (
    <Screen bottom>
      <Text style={st.muted}>
        {box.locked
          ? t('invite.locked')
          : t('invite.how')}
      </Text>
      <View style={st.space} onLayout={(e) => setSpace(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height))}>
        {space > 0 && (
          <View style={[StyleSheet.absoluteFill, st.middle]}>
            <View style={st.qr} accessible accessibilityLabel={t('invite.qr')}>
              <QRCode value={link} size={Math.min(280, space - 2 * QUIET)} ecl="M" />
            </View>
          </View>
        )}
      </View>
      <Text style={[st.code, width < 360 && { fontSize: 14 }]} selectable>
        {long}
      </Text>
      <Button
        label={t(copied ? 'invite.copied' : 'invite.send')}
        onPress={() => {
          setErr('');
          shareText(t('invite.message', { name: box.name, link }))
            .then(setCopied)
            .catch((e) => setErr(friendlyError(e)));
        }}
      />
      <ErrorText>{err}</ErrorText>
      <Text style={st.muted}>
        {t('invite.secret')}
      </Text>
    </Screen>
  );
}

/** White around the QR code, which cameras need to find it. */
const QUIET = 16;

const st = StyleSheet.create({
  muted: { color: C.inkSoft, fontSize: 15, lineHeight: 21, textAlign: 'center' },
  space: { flex: 1, minHeight: 170 },
  middle: { alignItems: 'center', justifyContent: 'center' },
  qr: { backgroundColor: '#fff', padding: QUIET, borderRadius: 8 },
  code: { color: C.gold, fontSize: 17, fontWeight: '800', textAlign: 'center' },
});
