import { StyleSheet, Text, View } from 'react-native';
import { GossipBoxArt } from '../components/GossipBoxArt';
import { Screen, useSmallScreen } from '../components/Screen';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';

/** What the app is and how a round goes. */
export default function About() {
  const { t } = useI18n();
  const small = useSmallScreen();
  const text = [st.text, small && st.smallText];
  const steps = [t('about.drop'), t('about.pull'), t('about.guess')];

  return (
    <Screen bottom>
      <View style={st.art}>
        <GossipBoxArt count={0} open={false} bump={0} size={small ? 96 : 180} caption="shh…" />
      </View>
      <Text style={[text, st.intro]}>{t('about.intro')}</Text>
      {steps.map((step, i) => (
        <View key={i} style={st.step}>
          <Text style={[text, st.number]}>{i + 1}</Text>
          <Text style={[text, { flex: 1 }]}>{step}</Text>
        </View>
      ))}
      <Text style={text}>{t('privacy.slips')}</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  art: { alignItems: 'center' },
  text: { color: C.inkSoft, fontSize: 17, lineHeight: 24 },
  smallText: { fontSize: 15, lineHeight: 20 },
  intro: { color: C.ink, fontWeight: '600' },
  step: { flexDirection: 'row', gap: 12 },
  number: { minWidth: 12, color: C.accent, fontWeight: '800' },
});
