import { SymbolView } from 'expo-symbols';
import { Redirect, router, Tabs, usePathname } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { DoomBrand } from '@/components/DoomBrand';
import { useDoomMotion } from '@/components/DoomMotion';
import Colors from '@/constants/Colors';
import { spacing, touchTarget } from '@/constants/Layout';
import { useForegroundGroupSync } from '@/lib/groups/useForegroundGroupSync';
import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useWelcome } from '@/lib/welcome';

export default function TabLayout() {
  const { seen } = useWelcome();
  const path = usePathname();
  if (!seen) {
    return <Redirect href={{ pathname: '/welcome', params: { next: path === '/leaderboard' ? 'groups' : 'today' } }} />;
  }
  return <AppTabs />;
}

function AppTabs() {
  useForegroundGroupSync();
  const colors = Colors[useColorScheme()];
  const path = usePathname();
  const { run } = useDoomMotion();

  return (
    <Tabs
      screenOptions={{
        animation: 'shift',
        tabBarActiveTintColor: colors.accent,
        tabBarItemStyle: { minHeight: touchTarget },
        tabBarLabelStyle: { fontWeight: '600' },
        tabBarInactiveTintColor: colors.secondaryText,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        listeners={{
          tabPress(event) {
            if (path === '/') return;
            event.preventDefault();
            run(() => router.navigate('/(tabs)'), { to: '/', reverse: true });
          },
        }}
        options={{
          title: 'Today',
          headerTitle: () => <DoomBrand />,
          headerRight: () => (
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" style={styles.settings}
              onPress={() => run(() => router.push('/settings'), { to: '/settings' })}>
              <SymbolView name={{ ios: 'gearshape', android: 'settings', web: 'settings' }}
                tintColor={colors.text} size={24} />
            </Pressable>
          ),
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'chart.bar',
                android: 'bar_chart',
                web: 'bar_chart',
              }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        listeners={{
          tabPress(event) {
            if (path === '/leaderboard') return;
            event.preventDefault();
            run(() => router.navigate('/(tabs)/leaderboard'), { to: '/leaderboard' });
          },
        }}
        options={{
          title: 'Groups',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'person.2',
                android: 'group',
                web: 'group',
              }}
              tintColor={color}
              size={24}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  settings: { minWidth: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
});
