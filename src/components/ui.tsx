import * as Haptics from 'expo-haptics';
import { ReactNode, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { LINE, fitLine, fitText } from '../lib/fitText';
import { useI18n } from '../lib/i18n';
import { C, F } from '../lib/theme';
import { Icon } from './Icon';

type BtnProps = {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'host' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  style?: ViewStyle;
};

export function Button({ label, onPress, kind = 'primary', disabled, busy, style }: BtnProps) {
  const bg = { primary: C.accent, ghost: 'transparent', host: C.gold, danger: 'transparent' }[kind];
  const fg = { primary: C.accentInk, ghost: C.ink, host: '#2B1B12', danger: C.danger }[kind];
  const border = kind === 'ghost' ? C.line : kind === 'danger' ? C.danger : bg;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor={C.inkFaint} {...props} style={[s.field, props.style]} />;
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={s.label}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <Text style={s.error}>{children}</Text>;
}

/** One line of handwriting. Long words, as in German or Greek, get smaller letters. */
export function HandLine({ children, size, color = C.ink, header }: { children: string; size: number; color?: string; header?: boolean }) {
  const [width, setWidth] = useState(0);
  const fontSize = fitLine(children, width, size);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexGrow: 1, flexShrink: 1 }}>
      <Text
        accessibilityRole={header ? 'header' : undefined}
        numberOfLines={1}
        adjustsFontSizeToFit
        // The handwriting has no Arabic letters, and its punctuation looks odd next to another font.
        style={[{ fontSize, lineHeight: size + 6, color }, /[\u0600-\u06ff]/.test(children) ? { fontWeight: '700' } : { fontFamily: F.hand }]}
      >
        {children}
      </Text>
    </View>
  );
}

/** About as wide as the longest word of a tight link, so that no word is broken in two. */
function widestWord(text: string) {
  const letters = Math.max(...text.split(/[\s-]/).map((word) => word.length));
  return letters * (/[\u0400-\u04ff]/.test(text) ? 9 : 7.6); // Cyrillic letters are wider
}

/** A small underlined action. Tight ones share a line: they are smaller, and may take two lines each. */
export function TextLink({ label, onPress, danger, disabled, tight }: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  tight?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[s.link, tight && [s.tightLink, { minWidth: widestWord(label) + 6 }]]} accessibilityRole="button">
      <Text style={[s.linkText, tight && s.tightLinkText, danger && { color: C.danger }]}>{label}</Text>
    </Pressable>
  );
}

// Browsers put a Latin name on the left even when the app runs from right to left. Phones don't.
const startOnWeb = Platform.OS === 'web' ? ({ textAlign: 'right' } as const) : null;

/** A full-width line in a list of settings. */
export function Row({ label, hint, danger, onPress, busy, disabled, children }: {
  label: string;
  hint?: string;
  danger?: boolean;
  onPress?: () => void;
  busy?: boolean;
  disabled?: boolean;
  children?: ReactNode; // goes at the end of the line
}) {
  const { rtl } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || disabled || busy}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [s.row, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[s.rowLabel, rtl && startOnWeb, danger && { color: C.danger }]}>{label}</Text>
        {hint ? <Text style={s.rowHint}>{hint}</Text> : null}
      </View>
      {busy ? <ActivityIndicator color={C.accent} /> : (children ?? (onPress && <Icon name={rtl ? 'back' : 'next'} color={C.inkFaint} size={20} />))}
    </Pressable>
  );
}

/** A cream paper slip with handwriting. */
export function PaperSlip({ text, tilt = 0, big }: { text: string; tilt?: number; big?: boolean }) {
  return (
    <View style={[s.paper, big && s.paperBig, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={s.paperFold} />
      <Text style={[s.paperText, big && s.paperTextBig]}>{text}</Text>
    </View>
  );
}

/** A slip that fills the space it gets, with letters sized so the whole text shows without scrolling. */
export function FitPaperSlip({ text, tilt = -1, onLongPress }: { text: string; tilt?: number; onLongPress?: () => void }) {
  const [space, setSpace] = useState<{ width: number; height: number } | null>(null);
  const fitted = space && fitText(text, space.width - 2 * FIT_PADDING, space.height - 2 * FIT_PADDING, 36);
  return (
    <View
      style={s.fit}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) setSpace({ width, height }); // a tab in the background has no size
      }}
    >
      {fitted && (
        <Pressable
          disabled={!onLongPress}
          onLongPress={onLongPress}
          style={[StyleSheet.absoluteFill, s.paper, s.fitPaper, { transform: [{ rotate: `${tilt}deg` }] }]}
        >
          <View style={s.paperFold} />
          <Text
            allowFontScaling={false} // the letters are already as big as they can be
            style={[s.paperText, { fontSize: fitted.fontSize, lineHeight: fitted.fontSize * LINE, textAlign: 'center' }]}
          >
            {fitted.text}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const FIT_PADDING = 16;

const s = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  field: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.bg,
    color: C.ink,
    fontSize: 17,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  card: {
    backgroundColor: C.bgRaised,
    borderRadius: 22,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  label: { color: C.inkSoft, fontSize: 14, lineHeight: 18, fontWeight: '600' },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  linkText: { color: C.inkSoft, fontSize: 15, textDecorationLine: 'underline' },
  tightLink: { flexShrink: 1, paddingHorizontal: 3 },
  tightLinkText: { fontSize: 13, lineHeight: 16, textAlign: 'center' },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: C.line },
  rowLabel: { color: C.ink, fontSize: 17, lineHeight: 21, fontWeight: '600' },
  rowHint: { color: C.inkFaint, fontSize: 14, lineHeight: 18 },
  error: { color: C.danger, fontSize: 15 },
  paper: {
    backgroundColor: C.paper,
    borderRadius: 6,
    paddingVertical: 18,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  paperBig: { paddingVertical: 34, paddingHorizontal: 24, minHeight: 180, justifyContent: 'center' },
  fit: { flex: 1, minHeight: 110 },
  fitPaper: { paddingVertical: FIT_PADDING, paddingHorizontal: FIT_PADDING, justifyContent: 'center' },
  paperFold: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: C.paperLine,
  },
  paperText: { fontFamily: F.hand, fontSize: 24, lineHeight: 28, color: C.paperInk },
  paperTextBig: { fontSize: 32, lineHeight: 37, textAlign: 'center' },
});
