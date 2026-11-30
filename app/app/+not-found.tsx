import { router, Stack, usePathname } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot, useDoomMotion } from '@/components/DoomMotion';
import { Text } from '@/components/Themed';

export default function NotFoundScreen() {
  const pathname = usePathname();
  const { run } = useDoomMotion();
  return (
    <>
      <Stack.Screen options={{ title: 'Page unavailable' }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text accessibilityRole="header" style={styles.title}>This page is unavailable.</Text>

        <DoomSpot name={pathname} />
        <ActionButton title="Go to Today" primary
          onPress={() => run(() => router.replace('/(tabs)'), { to: '/', reverse: true })} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 14,
  },
  title: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
  },
});
