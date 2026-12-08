import { Caveat_400Regular, Caveat_700Bold, useFonts } from '@expo-google-fonts/caveat';
import type { Preview } from '@storybook/react-native-web-vite';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { C } from '../src/lib/theme';

/** Loads the handwriting font the app uses, then draws the story on the app's plum background. */
function AppFrame({ children }: { children: ReactNode }) {
  const [fontsLoaded] = useFonts({ Caveat_400Regular, Caveat_700Bold });
  return (
    <View style={{ backgroundColor: C.bg, padding: 24, minHeight: '100%' }}>
      {fontsLoaded ? children : <ActivityIndicator color={C.accent} />}
    </View>
  );
}

const preview: Preview = {
  decorators: [
    (Story) => (
      <AppFrame>
        <Story />
      </AppFrame>
    ),
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { matchers: { color: /(background|color)$/i } },
  },
};

export default preview;
