import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, Language, setLanguage, useI18n } from '../lib/i18n';
import { C } from '../lib/theme';
import { Icon } from './Icon';
import { SheetPage } from './SheetPage';
import { Row, TextLink } from './ui';

const ROW = 54;

type Choice = { code: Language | null; name: string };

/** Pick the app's language, or let it follow the phone. A row in a list, or a small link. */
export function LanguageRow({ link, tight }: { link?: boolean; tight?: boolean }) {
  const { t, language } = useI18n();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const current = LANGUAGES.find((l) => l.code === language)!.name;

  return (
    <>
      {link ? (
        <TextLink tight={tight} label={current} onPress={() => setOpen(true)} />
      ) : (
        <Row label={t('you.language')} hint={current} onPress={() => setOpen(true)} />
      )}
      <SheetPage title={t('you.language')} visible={open} onClose={close} half>
        <LanguageList onPicked={close} />
      </SheetPage>
    </>
  );
}

function LanguageList({ onPicked }: { onPicked: () => void }) {
  const { t, chosen, rtl } = useI18n();
  const insets = useSafeAreaInsets();
  const list = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const choices: Choice[] = [{ code: null, name: t('you.automatic') }, ...LANGUAGES];
  const bottom = insets.bottom + 12;
  // Browsers put each name on the side its own script starts from. Phones keep them in line.
  const side = Platform.OS === 'web' && ({ textAlign: rtl ? 'right' : 'left' } as const);

  /** Opens with the current choice in the middle. */
  const showChosen = (height: number) => {
    if (placed.current || height <= 0) return;
    placed.current = true;
    const middle = choices.findIndex((l) => l.code === chosen) * ROW - (height - ROW) / 2;
    const end = choices.length * ROW + bottom - height;
    list.current?.scrollTo({ y: Math.max(0, Math.min(middle, end)), animated: false });
  };

  return (
    // Not a FlatList: this is inside the screen's own ScrollView as far as React knows, and FlatList warns about that.
    <ScrollView
      ref={list}
      style={st.list}
      contentContainerStyle={{ paddingBottom: bottom }}
      nestedScrollEnabled // on Android, the list scrolls before the sheet moves
      onLayout={(e) => showChosen(e.nativeEvent.layout.height)}
      accessibilityRole="radiogroup"
    >
      {choices.map((item) => {
        const on = item.code === chosen;
        return (
          <Pressable
            key={item.code ?? 'auto'}
            onPress={() => {
              setLanguage(item.code);
              onPicked();
            }}
            style={({ pressed }) => [st.item, pressed && { backgroundColor: C.line }]}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
          >
            <Text style={[st.name, side, on && { color: C.accent }]} numberOfLines={1} maxFontSizeMultiplier={1.6}>
              {item.name}
            </Text>
            {on && <Icon name="check" color={C.accent} size={22} />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  list: { flex: 1 },
  item: {
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  name: { flexShrink: 1, flexGrow: 1, color: C.ink, fontSize: 17, fontWeight: '600' },
});
