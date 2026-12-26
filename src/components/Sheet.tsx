import { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';

/** A panel that comes up from the bottom, for choices that don't need a screen of their own. */
export function Sheet({ title, visible, onClose, children }: {
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable style={st.shade} onPress={onClose} accessibilityRole="button" accessibilityLabel={t('action.close')} />
      <View style={[st.panel, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={st.title} accessibilityRole="header" numberOfLines={2}>
          {title}
        </Text>
        {children}
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  shade: { flex: 1, backgroundColor: 'rgba(10, 4, 14, 0.7)' },
  panel: {
    backgroundColor: C.bgRaised,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    gap: 12,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  title: { color: C.ink, fontSize: 20, fontWeight: '800' },
});
