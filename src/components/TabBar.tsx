import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { C } from '../lib/theme';
import { useKeyboardOpen } from '../lib/useKeyboardOpen';
import { Icon, IconName } from './Icon';

/** How far the slip of the open tab sticks out of the box. */
const RISE = 12;

/** `tabBarIcon` for a tab. */
export const tabIcon = (name: IconName) => {
  const TabIcon = () => <Icon name={name} color={C.paperInk} />;
  return TabIcon;
};

/** The bottom navigation: the front of the cardboard box, with the open tab as a paper slip sticking out of it. */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { width } = useWindowDimensions();
  const keyboard = useKeyboardOpen();
  if (keyboard) return null;
  // All labels get smaller together when one is long, as in Serbian or Latvian on a small phone.
  const longest = Math.max(...state.routes.map((r) => descriptors[r.key].options.title?.length ?? 0), 1);
  const room = (Math.min(width, 560) - 16) / state.routes.length;
  const fontSize = Math.max(10, Math.min(13, Math.floor((room / longest / 0.64) * 2) / 2));
  return (
    <View style={st.bar}>
      <View style={st.cardboard} />
      <View style={[st.row, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const on = state.index === i;
          return (
            <Pressable
              key={route.key}
              style={st.item}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              aria-selected={on}
              accessibilityLabel={options.title}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (on || event.defaultPrevented) return;
                Haptics.selectionAsync().catch(() => {});
                navigateToTab(route.key);
              }}
            >
              <Slip on={on} bottom={insets.bottom} />
              <View style={st.front}>{options.tabBarIcon?.({ focused: on, color: C.paperInk, size: 24 })}</View>
              <Text style={[st.label, { fontSize }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
                {options.title}
              </Text>
              {options.tabBarBadge ? (
                <View style={st.badge}>
                  <Text style={st.badgeText} maxFontSizeMultiplier={1.2}>
                    {options.tabBarBadge}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Slip({ on, bottom }: { on: boolean; bottom: number }) {
  const [up] = useState(() => new Animated.Value(on ? 1 : 0));
  useEffect(() => {
    Animated.spring(up, { toValue: on ? 1 : 0, friction: 8, tension: 90, useNativeDriver: true }).start();
  }, [on, up]);
  return (
    <Animated.View
      style={[
        st.slip,
        {
          bottom: -bottom - 8,
          opacity: up.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
          transform: [{ translateY: up.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { rotate: '-1.5deg' }],
        },
      ]}
    />
  );
}

const st = StyleSheet.create({
  bar: { backgroundColor: C.bg, overflow: 'hidden' },
  cardboard: {
    position: 'absolute',
    top: RISE,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.kraft,
    borderTopWidth: 5,
    borderTopColor: C.kraftDark,
  },
  row: { flexDirection: 'row', maxWidth: 560, width: '100%', alignSelf: 'center', paddingHorizontal: 8 },
  item: { flex: 1, height: 64 + RISE, paddingTop: RISE + 2, alignItems: 'center', justifyContent: 'center', gap: 2 },
  slip: { position: 'absolute', top: 2, left: 6, right: 6, backgroundColor: C.paper, borderRadius: 5 },
  front: { zIndex: 1 }, // browsers would draw the icon behind the slip
  label: { zIndex: 1, color: C.paperInk, fontWeight: '700' },
  badge: {
    position: 'absolute',
    top: RISE + 3,
    start: '58%',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: C.paperInk,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: C.paper, fontSize: 12, fontWeight: '800' },
});
