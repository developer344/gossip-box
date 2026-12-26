import { ReactNode, useMemo, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../lib/i18n';
import { C } from '../lib/theme';
import { Icon } from './Icon';

const CONTROLS = 48;

/** Turn pages by swiping. Spread the result on a View. */
export function useSwipe(turn: (by: 1 | -1) => void) {
  const { rtl } = useI18n();
  return useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 14 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        onPanResponderRelease: (_e, g) => {
          if (Math.abs(g.dx) > 40) turn(g.dx < 0 !== rtl ? 1 : -1);
        },
      }).panHandlers,
    [turn, rtl],
  );
}

/** ‹ 2 of 5 › */
export function PageControls({ page, pages, onTurn }: { page: number; pages: number; onTurn: (by: 1 | -1) => void }) {
  const { t } = useI18n();
  return (
    <View style={st.controls}>
      <Arrow by={-1} disabled={page === 0} onTurn={onTurn} />
      <Text style={st.count} accessibilityLiveRegion="polite">
        {t('action.page', { page: page + 1, pages })}
      </Text>
      <Arrow by={1} disabled={page >= pages - 1} onTurn={onTurn} />
    </View>
  );
}

function Arrow({ by, disabled, onTurn }: { by: 1 | -1; disabled: boolean; onTurn: (by: 1 | -1) => void }) {
  const { t, rtl } = useI18n();
  return (
    <Pressable
      onPress={() => onTurn(by)}
      disabled={disabled}
      style={({ pressed }) => [st.arrow, { opacity: disabled ? 0.3 : pressed ? 0.7 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={t(by === 1 ? 'action.next' : 'action.previous')}
    >
      <Icon name={(by === 1) !== rtl ? 'next' : 'back'} color={C.ink} />
    </Pressable>
  );
}

/** A list that turns pages instead of scrolling. It shows as many rows as fit in the space it gets. */
export function PagedGrid<T>({ items, keyOf, render, rowHeight, columns = 1, gap = 10 }: {
  items: T[];
  keyOf: (item: T) => string;
  render: (item: T) => ReactNode;
  rowHeight: number;
  columns?: number;
  gap?: number;
}) {
  const [height, setHeight] = useState(0);
  const [wanted, setWanted] = useState(0);
  const fits = (space: number) => Math.max(1, Math.floor((space + gap) / (rowHeight + gap))) * columns;
  const single = items.length <= fits(height);
  const perPage = single ? fits(height) : fits(height - CONTROLS);
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const page = Math.min(wanted, pages - 1);
  const turn = useMemo(() => (by: 1 | -1) => setWanted(Math.max(0, Math.min(pages - 1, page + by))), [page, pages]);
  const swipe = useSwipe(turn);

  return (
    <View style={{ flex: 1, minHeight: rowHeight }} onLayout={(e) => setHeight((h) => e.nativeEvent.layout.height || h)} {...swipe}>
      {height > 0 && (
        <View style={StyleSheet.absoluteFill}>
          <View style={[st.grid, { margin: -gap / 2 }]}>
            {items.slice(page * perPage, (page + 1) * perPage).map((item) => (
              <View key={keyOf(item)} style={{ width: `${100 / columns}%`, height: rowHeight + gap, padding: gap / 2 }}>
                {render(item)}
              </View>
            ))}
          </View>
          {pages > 1 && (
            <View style={st.bottom}>
              <PageControls page={page} pages={pages} onTurn={turn} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  controls: { height: CONTROLS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20 },
  arrow: { width: 48, height: 44, alignItems: 'center', justifyContent: 'center' },
  count: { color: C.inkSoft, fontSize: 15, fontWeight: '600', minWidth: 60, textAlign: 'center' },
});
