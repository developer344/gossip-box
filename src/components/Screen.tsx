import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardScreen } from './KeyboardScreen';
import { HandLine } from './ui';

/** Phones as small as an iPhone SE leave out hints and spacing. */
export const useSmallScreen = () => useWindowDimensions().height < 700;

/**
 A page that fills the screen exactly, so there is nothing to scroll. Give one child `flex: 1` to take up the slack.
 It can still move if it has to: when the keyboard covers a field, or with very large system text.
*/
export function Screen({ children, top, bottom, style }: {
  children: ReactNode;
  top?: boolean; // no header above it
  bottom?: boolean; // no tab bar below it
  style?: ViewStyle;
}) {
  const insets = useSafeAreaInsets();
  const small = useSmallScreen();
  return (
    <KeyboardScreen
      bounces={false}
      overScrollMode="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        st.page,
        { gap: small ? 10 : 16, paddingTop: (top ? insets.top : 0) + 12, paddingBottom: (bottom ? insets.bottom : 0) + 12 },
        style,
      ]}
    >
      {children}
    </KeyboardScreen>
  );
}

export function Title({ children }: { children: string }) {
  return (
    <View>
      <HandLine size={42} header>
        {children}
      </HandLine>
    </View>
  );
}

const st = StyleSheet.create({
  page: { flexGrow: 1, paddingHorizontal: 20, maxWidth: 560, width: '100%', alignSelf: 'center' },
});
