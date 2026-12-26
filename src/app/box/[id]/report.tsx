import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen, useSmallScreen } from '../../../components/Screen';
import { Button, ErrorText, FitPaperSlip } from '../../../components/ui';
import { REPORT_REASONS, friendlyError, reportSlip, useBox } from '../../../lib/boxes';
import { TextKey, useI18n } from '../../../lib/i18n';
import { hideSlip } from '../../../lib/safety';
import { C } from '../../../lib/theme';

/** The server gets the reason in English; this is what people read. */
const REASONS: Record<(typeof REPORT_REASONS)[number], TextKey> = {
  'Bullying or harassment': 'report.bullying',
  Hate: 'report.hate',
  'Threat or danger': 'report.threat',
  'Sexual content': 'report.sexual',
  'Private information': 'report.private',
  'Something else': 'report.other',
};

/** Report a slip. The developer can't read slips, so this is the one time a text leaves the box, and it says so. */
export default function Report() {
  const { t } = useI18n();
  const small = useSmallScreen();
  const { id, slip: slipId } = useLocalSearchParams<{ id: string; slip: string }>();
  const { box } = useBox(String(id));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const slip = box?.revealed.find((s) => s.id === slipId);

  if (sent) {
    return (
      <View style={st.center}>
        <Text style={st.title}>{t('report.thanks')}</Text>
        <Text style={st.text}>{t('report.sent')}</Text>
        <Button label={t('report.back')} onPress={() => router.back()} />
      </View>
    );
  }
  if (!box || !slip?.text) {
    return (
      <View style={st.center}>
        <Text style={st.text}>{t('error.slipGone')}</Text>
      </View>
    );
  }
  const text = slip.text;

  async function send() {
    setBusy(true);
    setErr('');
    try {
      await reportSlip(box!.id, slip!.id, reason, text);
      setSent(true);
      hideSlip(slip!.id).catch(() => {});
    } catch (e) {
      setErr(friendlyError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen bottom>
      <FitPaperSlip text={text} />
      <Text style={st.title}>{t('report.what')}</Text>
      <View style={[st.reasons, small && { gap: 6 }]} accessibilityRole="radiogroup">
        {REPORT_REASONS.map((r) => (
          <Pressable
            key={r}
            onPress={() => setReason(r)}
            style={[st.reason, reason === r && st.reasonOn]}
            accessibilityRole="radio"
            accessibilityState={{ checked: reason === r }}
          >
            <Text style={[st.reasonText, reason === r && { color: C.accentInk }]}>{t(REASONS[r])}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.text, small && st.smallText]}>
        {t('report.explain')}
      </Text>
      <Button label={t('report.send')} kind="danger" onPress={send} busy={busy} disabled={!reason} />
      <ErrorText>{err}</ErrorText>
    </Screen>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  title: { color: C.ink, fontSize: 19, fontWeight: '800' },
  text: { color: C.inkSoft, fontSize: 14, lineHeight: 19 },
  smallText: { fontSize: 13, lineHeight: 16 },
  reason: { flexGrow: 1, flexBasis: '45%', minHeight: 44, borderRadius: 10, borderWidth: 1.5, borderColor: C.line, paddingHorizontal: 4, justifyContent: 'center' },
  reasonOn: { backgroundColor: C.accent, borderColor: C.accent },
  reasonText: { color: C.ink, fontSize: 14, fontWeight: '600', textAlign: 'center' },
});
