import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LegalBlock, LegalDocument, LegalSpan, friendlyError, getLegal } from '../lib/boxes';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';
import { SheetPage } from './SheetPage';
import { ErrorText, TextLink } from './ui';

/** The privacy policy or the terms of use, over whatever you were doing. `document` is null while it's closed. */
export function LegalSheet({ document, onClose }: { document: LegalDocument | null; onClose: () => void }) {
  const { t } = useI18n();
  // Which one to show: the one asked for, until a link in it leads to the other. Stays while the sheet slides away.
  const [asked, setAsked] = useState(document);
  const [shown, setShown] = useState<LegalDocument>(document ?? 'terms');
  if (document !== asked) {
    setAsked(document);
    if (document) setShown(document);
  }

  return (
    <SheetPage
      title={t(shown === 'terms' ? 'you.terms' : 'you.policy')}
      visible={document !== null}
      onClose={onClose}
      action={<TextLink label={t('action.close')} onPress={onClose} />}
    >
      {asked && <Content key={shown} document={shown} onOpen={setShown} />}
    </SheetPage>
  );
}

function Content({ document, onOpen }: { document: LegalDocument; onOpen: (other: LegalDocument) => void }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [blocks, setBlocks] = useState<LegalBlock[] | null>(); // undefined while loading, null if not published
  const [err, setErr] = useState('');
  useEffect(() => {
    let gone = false;
    getLegal(document).then(
      (found) => !gone && setBlocks(found),
      (e) => !gone && setErr(friendlyError(e)),
    );
    return () => {
      gone = true;
    };
  }, [document]);

  function follow(href: string) {
    if (href === '/privacy') onOpen('privacy');
    else if (href === '/terms') onOpen('terms');
    else Linking.openURL(href).catch(() => {});
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.content, { paddingBottom: insets.bottom + 32 }]} nestedScrollEnabled>
      {err ? <ErrorText>{err}</ErrorText> : null}
      {blocks === undefined && !err && <ActivityIndicator color={C.accent} style={{ marginTop: 40 }} />}
      {blocks === null && <Text style={st.text}>{t('legal.unpublished')}</Text>}
      {blocks && (
        // The documents are in English, also when the app runs from right to left. Browsers follow `dir` for that.
        <View style={[st.document, { direction: 'ltr' }]} {...(Platform.OS === 'web' && { dir: 'ltr' })}>
          {blocks.map((block, i) => (
            <Block key={i} block={block} onLink={follow} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function Block({ block, onLink }: { block: LegalBlock; onLink: (href: string) => void }) {
  const words = (text: LegalSpan[]) =>
    text.map(({ text, bold, href }, i) => (
      <Text
        key={i}
        style={[bold && st.bold, href !== undefined && st.link]}
        onPress={href === undefined ? undefined : () => onLink(href)}
        accessibilityRole={href === undefined ? undefined : 'link'}
      >
        {text}
      </Text>
    ));

  switch (block.kind) {
    case 'heading':
      return (
        <Text style={[st.heading, block.level === 1 && st.bigHeading]} accessibilityRole="header">
          {words(block.text)}
        </Text>
      );
    case 'item':
      return (
        <View style={st.item}>
          <Text style={st.text}>{block.box ? '☐' : '•'}</Text>
          <Text selectable style={[st.text, { flex: 1 }]}>
            {words(block.text)}
          </Text>
        </View>
      );
    case 'row':
      return (
        <View style={st.row}>
          {block.cells.map((cell, i) => (
            <Text key={i} selectable style={[st.cell, { flex: i === 0 ? 2 : 3 }, (block.head || i === 0) && st.bold]}>
              {words(cell)}
            </Text>
          ))}
        </View>
      );
    case 'line':
      return <View style={st.line} />;
    case 'text':
      return (
        <Text selectable style={st.text}>
          {words(block.text)}
        </Text>
      );
    default:
      return null; // something a newer server sends
  }
}

const st = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8 },
  document: { gap: 12 },
  text: { color: C.inkSoft, fontSize: 16, lineHeight: 24 },
  bold: { color: C.ink, fontWeight: '700' },
  link: { color: C.accent, textDecorationLine: 'underline' },
  heading: { color: C.ink, fontSize: 18, lineHeight: 24, fontWeight: '800', marginTop: 14 },
  bigHeading: { fontSize: 22, lineHeight: 28 },
  item: { flexDirection: 'row', gap: 10 },
  row: { flexDirection: 'row', gap: 14, borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 12 },
  cell: { color: C.inkSoft, fontSize: 14, lineHeight: 20 },
  line: { height: 1, backgroundColor: C.line, marginVertical: 14 },
});
