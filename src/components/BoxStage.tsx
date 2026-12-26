import { ReactNode, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useKeyboardOpen } from '../lib/useKeyboardOpen';
import { GossipBoxArt } from './GossipBoxArt';

type Props = { count: number; open: boolean; bump: number; caption?: string; children?: ReactNode };

/** The cardboard box, as big as the space left on the screen. It makes way for the keyboard. */
export function BoxStage({ children, ...art }: Props) {
  const [height, setHeight] = useState(0);
  const keyboard = useKeyboardOpen();
  const size = Math.min(240, Math.floor(height / 0.92));
  if (keyboard) return null;
  return (
    <View style={st.stage} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {/* Out of the flow, so the drawing never keeps the page from getting shorter. */}
      <View style={[StyleSheet.absoluteFill, st.middle]}>
        {size >= 90 && <GossipBoxArt {...art} size={size} />}
        {children}
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  stage: { flex: 1 },
  middle: { alignItems: 'center', justifyContent: 'center' },
});
