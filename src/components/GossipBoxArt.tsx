import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { C, F } from '../lib/theme';

type Props = {
  count: number;
  open: boolean;
  bump: number; // change this number to make the box wobble (a slip just landed)
  size?: number;
  caption?: string; // shown on the sticker instead of the slip count
};

/** The cardboard gossip box, drawn with plain views. */
export function GossipBoxArt({ count, open, bump, size = 240, caption }: Props) {
  const { t } = useI18n();
  const [wobble] = useState(() => new Animated.Value(0));
  const [lid] = useState(() => new Animated.Value(open ? 1 : 0));

  useEffect(() => {
    if (!bump) return;
    wobble.setValue(0);
    Animated.sequence([
      Animated.timing(wobble, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(wobble, { toValue: -1, duration: 120, useNativeDriver: true }),
      Animated.spring(wobble, { toValue: 0, friction: 3, useNativeDriver: true }),
    ]).start();
  }, [bump, wobble]);

  useEffect(() => {
    Animated.timing(lid, {
      toValue: open ? 1 : 0,
      duration: 650,
      easing: Easing.out(Easing.back(1.6)),
      useNativeDriver: true,
    }).start();
  }, [open, lid]);

  const w = size;
  const scale = Math.min(1, size / 200); // of the letters on the sticker
  const h = size * 0.62;
  const rotate = wobble.interpolate({ inputRange: [-1, 1], outputRange: ['-3deg', '3deg'] });
  const lidRotate = lid.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-16deg'] });
  const lidLift = lid.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.16] });
  const lidShift = lid.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.1] });
  const peek = lid.interpolate({ inputRange: [0, 1], outputRange: [size * 0.1, -size * 0.04] });
  const shown = Math.min(count, 5);

  return (
    <Animated.View style={{ width: w, height: h + size * 0.28, transform: [{ rotate }] }}>
      {/* slips peeking out when open */}
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center' }]} pointerEvents="none">
        {Array.from({ length: open ? shown : 0 }).map((_, i) => (
          <Animated.View
            key={i}
            style={[
              st.peek,
              {
                width: w * 0.22,
                height: w * 0.3,
                top: size * 0.12,
                left: w * (0.18 + i * 0.13),
                transform: [{ translateY: peek }, { rotate: `${(i - 2) * 9}deg` }],
              },
            ]}
          />
        ))}
      </View>

      {/* lid */}
      <Animated.View
        style={[
          st.lid,
          {
            top: size * 0.2,
            width: w * 1.04,
            left: -w * 0.02,
            height: size * 0.12,
            transform: [{ translateY: lidLift }, { translateX: lidShift }, { rotate: lidRotate }],
          },
        ]}
      >
        <View style={[st.slot, { width: w * 0.42, height: size * 0.035 }]} />
      </Animated.View>

      {/* body */}
      <View style={[st.body, { top: size * 0.32, height: h - size * 0.04 }]}>
        <View style={st.bodyShade} />
        <View style={[st.sticker, { transform: [{ rotate: '-4deg' }] }]}>
          {caption ? (
            <Text style={[st.stickerBig, captionSize(caption, scale)]} numberOfLines={2}>
              {caption}
            </Text>
          ) : (
            <>
              <Text style={[st.stickerBig, { fontSize: 40 * scale, lineHeight: 42 * scale }]}>{count}</Text>
              <Text style={[st.stickerSmall, { fontSize: 20 * scale, lineHeight: 22 * scale }]}>{t('collect.slips', { count })}</Text>
            </>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

/** Long box names get smaller letters, so they fit on the sticker. */
function captionSize(caption: string, scale: number) {
  const fontSize = Math.round((caption.length <= 8 ? 40 : caption.length <= 16 ? 30 : 22) * scale);
  return { fontSize, lineHeight: fontSize + 2, paddingHorizontal: 6 }; // the letters lean out of their line
}

const st = StyleSheet.create({
  peek: {
    position: 'absolute',
    backgroundColor: C.paper,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: C.paperLine,
  },
  lid: {
    position: 'absolute',
    backgroundColor: C.kraftDark,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  slot: { backgroundColor: '#2A1408', borderRadius: 99 },
  body: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: C.kraft,
    borderRadius: 10,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  bodyShade: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: '22%',
    backgroundColor: C.kraftShadow,
    opacity: 0.35,
  },
  sticker: {
    maxWidth: '88%',
    backgroundColor: C.paper,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 4,
    alignItems: 'center',
  },
  stickerBig: { fontFamily: F.hand, fontSize: 40, lineHeight: 42, color: C.paperInk, textAlign: 'center' },
  stickerSmall: { fontFamily: F.hand, fontSize: 20, lineHeight: 22, color: C.paperInk },
});
