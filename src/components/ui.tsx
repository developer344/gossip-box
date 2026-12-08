import * as Haptics from 'expo-haptics';
import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { C, F } from '../lib/theme';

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

/** A cream paper slip with handwriting. */
export function PaperSlip({ text, tilt = 0, big }: { text: string; tilt?: number; big?: boolean }) {
  return (
    <View style={[s.paper, big && s.paperBig, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={s.paperFold} />
      <Text style={[s.paperText, big && s.paperTextBig]}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 17, fontWeight: '700' },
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
  label: { color: C.inkSoft, fontSize: 14, fontWeight: '600' },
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
