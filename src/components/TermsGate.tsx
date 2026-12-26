import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LegalDocument } from '../lib/boxes';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';
import { LanguageRow } from './LanguageRow';
import { LegalSheet } from './LegalSheet';
import { useSmallScreen } from './Screen';
import { Button, HandLine, TextLink } from './ui';

const KEY = 'gossipbox:terms';

/** Nobody can use the app before agreeing to the rules. Asks again when the terms change. */
export function TermsGate({ date }: { date: string | null }) {
  const insets = useSafeAreaInsets();
  const { t, language } = useI18n();
  const { width, height } = useWindowDimensions();
  const small = useSmallScreen();
  // Some languages need more room: the letters get smaller until everything fits.
  const page = `${language} ${width}x${height}`;
  const [fit, setFit] = useState({ page, less: 0 });
  const less = fit.page === page ? fit.less : 0;
  const size = (small ? 15 : 17) - less;
  const text = { color: C.inkSoft, fontSize: size, lineHeight: Math.round(size * 1.35) };
  const room = height - insets.top - insets.bottom - 32;
  const version = date ?? 'draft';
  const [agreed, setAgreed] = useState<string | null>(); // undefined while loading
  const [reading, setReading] = useState<LegalDocument | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(setAgreed, () => setAgreed(null));
  }, []);

  return (
    <Modal
      visible={agreed !== undefined && agreed !== version}
      animationType="fade"
      onRequestClose={() => {}}
      // Without these, Android leaves the app showing behind the system bars.
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={[st.page, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <View
          style={{ gap: small ? 8 : 14 }}
          onLayout={(e) => {
            if (e.nativeEvent.layout.height > room + 1 && size > 12) setFit({ page, less: less + 1 });
          }}
        >
          <View>
            <HandLine size={small ? 34 : 44} header>
              {t('terms.title')}
            </HandLine>
          </View>
          {agreed ? <Text style={text}>{t('terms.changed')}</Text> : null}
          <Text style={text}>{t('terms.intro')}</Text>
          <Text style={text}>{`• ${t('terms.bullying')}`}</Text>
          <Text style={text}>{`• ${t('terms.sexual')}`}</Text>
          <Text style={text}>{`• ${t('terms.private')}`}</Text>
          <Text style={text}>{`• ${t('terms.report')}`}</Text>
          <Text style={text}>{t('terms.age')}</Text>
          <View style={st.links}>
            <TextLink tight={small} label={t('you.terms')} onPress={() => setReading('terms')} />
            <TextLink tight={small} label={t('you.policy')} onPress={() => setReading('privacy')} />
            <LanguageRow link tight={small} />
          </View>
          <Button
            label={t('terms.agree')}
            onPress={() => {
              setAgreed(version);
              AsyncStorage.setItem(KEY, version).catch(() => {});
            }}
          />
        </View>
        <LegalSheet document={reading} onClose={() => setReading(null)} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, justifyContent: 'center', paddingHorizontal: 28 },
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 },
});
