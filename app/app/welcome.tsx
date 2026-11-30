import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ActionButton';
import { DoomBrand } from '@/components/DoomBrand';
import { DoomSpot, useDoomBack, useDoomMotion } from '@/components/DoomMotion';
import { TrackingSetup } from '@/components/TrackingSetup';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useWelcome } from '@/lib/welcome';
import ReelTracker from '@/modules/reel-tracker';

export default function WelcomeScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { finish } = useWelcome();
  const { width, fontScale } = useWindowDimensions();
  const mascotWidth = Math.min(205, width * 0.6) / Math.max(1, Math.min(fontScale, 1.5));
  const [setup, setSetup] = useState(false);
  const colors = Colors[useColorScheme()];
  const { run } = useDoomMotion();
  function returnToWelcome() {
    run(() => setSetup(false), { to: '/welcome', reverse: true });
  }
  useDoomBack(setup ? returnToWelcome : null);

  function enterApp() {
    const groups = next === 'groups';
    run(() => {
      finish();
      router.replace(groups ? '/(tabs)/leaderboard' : '/(tabs)');
    }, { to: groups ? '/leaderboard' : '/' });
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={[styles.content, setup && styles.setupContent]}>
        <DoomBrand centered />
        {setup ? (
          <>
            <TrackingSetup onDone={enterApp} />
            <ActionButton title="Back to welcome" quiet onPress={returnToWelcome} />
          </>
        ) : (
          <>
            <View style={styles.hero}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>See how much you scroll.</Text>
              <Text style={[styles.subtitle, { color: colors.secondaryText }]}>Count the Instagram Reels you watch each day.</Text>
              <DoomSpot name="/welcome" pose="phone" width={mascotWidth} />
            </View>
            <View style={styles.actions}>
              {ReelTracker && <ActionButton title="Set up tracking" primary
                onPress={() => run(() => setSetup(true), { to: '/welcome' })} />}
              <ActionButton title={ReelTracker ? 'Explore first' : 'Open DOOMscroll'} quiet={!!ReelTracker}
                primary={!ReelTracker} onPress={enterApp} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 20,
  },
  setupContent: { gap: 16 },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 10, gap: 12 },
  title: { textAlign: 'center', fontSize: 39, fontWeight: '700', letterSpacing: -1.2 },
  subtitle: { textAlign: 'center', fontSize: 18, lineHeight: 26, maxWidth: 300 },
  actions: { gap: 8 },
});
