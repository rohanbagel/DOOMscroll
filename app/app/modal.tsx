import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot, useDoomStackBack } from '@/components/DoomMotion';
import { Text } from '@/components/Themed';

export default function ModalScreen() {
  const back = useDoomStackBack();
  return (
    <>
      <Stack.Screen options={{ title: 'About tracking' }} />
      <ScrollView contentContainerStyle={styles.container}>
        <Text accessibilityRole="header" style={styles.title}>Instagram Reel tracking</Text>
        <Text style={styles.body}>
          Today shows the Reels DOOMscroll counted on this Android device. Open Hourly activity for the day’s breakdown.
        </Text>
        <DoomSpot name="/modal" />
        <ActionButton title="Close" onPress={back} />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  body: { fontSize: 16, lineHeight: 24, textAlign: 'center', maxWidth: 400 },
});
