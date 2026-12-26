import { Stack, Tabs, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { TabBar, tabIcon } from '../../../../components/TabBar';
import { JoinHere } from '../../../../components/box/JoinHere';
import { Button } from '../../../../components/ui';
import { uid, useBox } from '../../../../lib/boxes';
import { BoxContext } from '../../../../lib/currentBox';
import { useI18n } from '../../../../lib/i18n';
import { forgetBox, saveBox } from '../../../../lib/local';
import { C } from '../../../../lib/theme';

/** One box: loads it, and shows its sections in the bottom bar to people who can read it. */
export default function BoxTabs() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const boxId = String(id);
  const me = uid();
  const { box, loading, error } = useBox(boxId);

  const savedId = box?.id;
  const savedName = box?.name;
  const savedCode = box?.code;
  useEffect(() => {
    if (savedId && savedName !== undefined && savedCode !== undefined) saveBox({ id: savedId, name: savedName, code: savedCode });
  }, [savedId, savedName, savedCode]);

  const current = useMemo(() => box && { box, me, isHost: box.hostId === me }, [box, me]);

  if (loading && !box) {
    return (
      <View style={st.center}>
        <ActivityIndicator color={C.accent} size="large" />
      </View>
    );
  }
  if (!box || !current) {
    return (
      <View style={st.center}>
        <Text style={st.muted}>{error ?? t('error.boxGone')}</Text>
        <Button
          label={t('box.forget')}
          kind="ghost"
          onPress={async () => {
            await forgetBox(boxId);
            router.dismissTo('/');
          }}
        />
      </View>
    );
  }

  const canRead = box.isMember && Boolean(box.secret);
  return (
    <BoxContext value={current}>
      <Stack.Screen
        options={{
          title: box.name,
          headerRight: () =>
            canRead && (
              <Pressable onPress={() => router.push(`/box/${box.id}/invite`)} hitSlop={8} style={st.invite} accessibilityRole="button">
                <Text style={st.inviteText}>{t('box.invite')}</Text>
              </Pressable>
            ),
        }}
      />
      {canRead ? (
        <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
          <Tabs.Screen name="index" options={{ title: t('nav.box'), tabBarIcon: tabIcon('boxes') }} />
          <Tabs.Screen name="slips" options={{ title: t('nav.slips'), tabBarIcon: tabIcon('slips'), tabBarBadge: box.revealed.length || undefined }} />
          <Tabs.Screen name="people" options={{ title: t('nav.people'), tabBarIcon: tabIcon('people') }} />
          <Tabs.Screen name="settings" options={{ title: t('nav.settings'), tabBarIcon: tabIcon('settings') }} />
        </Tabs>
      ) : (
        <JoinHere />
      )}
    </BoxContext>
  );
}

const st = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  muted: { color: C.inkSoft, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  invite: { backgroundColor: C.gold, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, marginHorizontal: 8 },
  inviteText: { color: '#2B1B12', fontWeight: '800', fontSize: 15 },
});
