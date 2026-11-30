import { router, Stack, usePathname } from 'expo-router';
import { StyleSheet } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot, useDoomMotion } from '@/components/DoomMotion';
import { Text, View } from '@/components/Themed';

export default function NotFoundScreen() {
  const pathname = usePathname();
  const { run } = useDoomMotion();
  return (
    <>
      <Stack.Screen options={{ title: 'Oops!' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This screen doesn&apos;t exist.</Text>

        <DoomSpot name={pathname} />
        <ActionButton title="Go to Today" primary
          onPress={() => run(() => router.replace('/(tabs)'), { to: '/', reverse: true })} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});
