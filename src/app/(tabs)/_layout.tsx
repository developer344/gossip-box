import { Tabs } from 'expo-router';
import { TabBar, tabIcon } from '../../components/TabBar';
import { useI18n } from '../../lib/i18n';
import { C } from '../../lib/theme';

export default function HomeTabs() {
  const { t } = useI18n();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.bg } }}>
      <Tabs.Screen name="index" options={{ title: t('nav.boxes'), tabBarIcon: tabIcon('boxes') }} />
      <Tabs.Screen name="enter" options={{ title: t('nav.join'), tabBarIcon: tabIcon('join') }} />
      <Tabs.Screen name="new" options={{ title: t('nav.new'), tabBarIcon: tabIcon('add') }} />
      <Tabs.Screen name="you" options={{ title: t('nav.you'), tabBarIcon: tabIcon('you') }} />
    </Tabs>
  );
}
