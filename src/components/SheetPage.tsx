import { BottomSheet, RNHostView } from '@expo/ui';
import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';

/** The phone's own bottom sheet, with a title. Drag it down to close it. Give the child `flex: 1` and let it scroll. */
export function SheetPage({ title, visible, onClose, half, action, children }: {
  title: string;
  visible: boolean;
  onClose: () => void;
  half?: boolean; // opens halfway; drag it up for more
  action?: ReactNode; // next to the title
  children: ReactNode;
}) {
  const { rtl } = useI18n();
  return (
    <BottomSheet
      isPresented={visible}
      onDismiss={onClose}
      snapPoints={half ? ['half', 'full'] : ['full']}
      contentPadding={0}
      containerColor={C.bgRaised}
    >
      <RNHostView>
        {/* The sheet is outside the app's own layout, so it has to be told which way to read. */}
        <View style={[st.page, { direction: rtl ? 'rtl' : 'ltr' }]}>
          <View style={st.top}>
            <Text style={st.title} accessibilityRole="header" numberOfLines={2}>
              {title}
            </Text>
            {action}
          </View>
          {children}
        </View>
      </RNHostView>
    </BottomSheet>
  );
}

const st = StyleSheet.create({
  page: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 20, marginTop: 18, marginBottom: 4 },
  title: { flex: 1, color: C.ink, fontSize: 20, fontWeight: '800' },
});
