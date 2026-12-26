import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { GossipBoxArt } from '../../components/GossipBoxArt';
import { LegalSheet } from '../../components/LegalSheet';
import { PagedGrid } from '../../components/Pager';
import { Screen, Title } from '../../components/Screen';
import { Button, Card, TextLink } from '../../components/ui';
import { useConnection } from '../../lib/boxes';
import { fitWords } from '../../lib/fitText';
import { useI18n } from '../../lib/i18n';
import { SavedBox, getSavedBoxes, privacyChanged, privacySeen } from '../../lib/local';
import { C, F } from '../../lib/theme';

/** The boxes you're in. */
export default function Boxes() {
  const { t } = useI18n();
  const [boxes, setBoxes] = useState<SavedBox[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      getSavedBoxes().then(setBoxes);
    }, []),
  );

  return (
    <Screen top>
      <Title>The Gossip Box</Title>
      <PolicyNotice />
      {boxes?.length === 0 && (
        <View style={st.empty}>
          <GossipBoxArt count={0} open={false} bump={0} size={210} caption="shh…" />
          <Text style={st.text}>{t('home.empty')}</Text>
          <View style={st.buttons}>
            <Button label={t('home.join')} onPress={() => router.navigate('/enter')} />
            <Button label={t('home.new')} kind="ghost" onPress={() => router.navigate('/new')} />
          </View>
        </View>
      )}
      {boxes && boxes.length > 0 && (
        <PagedGrid items={boxes} keyOf={(b) => b.id} columns={2} rowHeight={124} gap={14} render={(b) => <BoxTile box={b} />} />
      )}
    </Screen>
  );
}

/** A small cardboard box with its name on the sticker. */
function BoxTile({ box }: { box: SavedBox }) {
  const page = Math.min(useWindowDimensions().width, 560);
  const fontSize = fitWords(box.name, (page - 54) / 2 - 44, 24);
  return (
    <Pressable
      onPress={() => router.push(`/box/${box.id}`)}
      style={({ pressed }) => [{ flex: 1 }, pressed && { transform: [{ scale: 0.97 }] }]}
      accessibilityRole="button"
      accessibilityLabel={box.name}
    >
      <View style={st.lid}>
        <View style={st.slot} />
      </View>
      <View style={st.body}>
        <View style={st.sticker}>
          <Text style={[st.name, { fontSize, lineHeight: fontSize + 3 }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {box.name}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function PolicyNotice() {
  const { t } = useI18n();
  const { privacyDate } = useConnection();
  const [changed, setChanged] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    if (privacyDate) privacyChanged(privacyDate).then(setChanged);
  }, [privacyDate]);
  if (!changed || !privacyDate) return null;
  return (
    <Card style={{ paddingVertical: 10, gap: 0 }}>
      <Text style={st.notice}>{t('home.policyChanged')}</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <TextLink label={t('home.readIt')} onPress={() => setReading(true)} />
        <TextLink
          label={t('action.ok')}
          onPress={() => {
            setChanged(false);
            privacySeen(privacyDate).catch(() => {});
          }}
        />
      </View>
      <LegalSheet document={reading ? 'privacy' : null} onClose={() => setReading(false)} />
    </Card>
  );
}

const st = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 },
  text: { color: C.inkSoft, fontSize: 17, lineHeight: 24, textAlign: 'center', maxWidth: 280 },
  buttons: { alignSelf: 'stretch', gap: 10 },
  lid: { height: 22, backgroundColor: C.kraftDark, borderRadius: 6, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  slot: { width: '42%', height: 6, borderRadius: 3, backgroundColor: '#2A1408' },
  body: {
    flex: 1,
    marginTop: -3,
    marginHorizontal: 5,
    backgroundColor: C.kraft,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  sticker: { backgroundColor: C.paper, borderRadius: 3, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '100%', transform: [{ rotate: '-2deg' }] },
  name: { fontFamily: F.hand, paddingHorizontal: 2, color: C.paperInk, textAlign: 'center' },
  notice: { color: C.ink, fontSize: 16, fontWeight: '700' },
});
