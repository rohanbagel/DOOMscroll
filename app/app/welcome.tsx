import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ActionButton';
import { TrackingSetup } from '@/components/TrackingSetup';
import Colors from '@/constants/Colors';
import { useWelcome } from '@/lib/welcome';
import ReelTracker from '@/modules/reel-tracker';

const colors = Colors.dark;

export default function WelcomeScreen() {
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { finish } = useWelcome();
  const [setup, setSetup] = useState(false);

  useEffect(() => {
    if (!setup) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setSetup(false);
      return true;
    });
    return () => subscription.remove();
  }, [setup]);

  function enterApp() {
    finish();
    router.replace(next === 'groups' ? '/(tabs)/leaderboard' : '/(tabs)');
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, setup && styles.setupContent]}>
        <Text style={styles.wordmark}>DOOMscroll</Text>
        {setup ? (
          <TrackingSetup dark onDone={enterApp} />
        ) : (
          <>
            <View style={styles.hero}>
              <Image source={require('../assets/images/broken-loop.png')} style={styles.logo}
                resizeMode="contain" accessible={false} />
              <Text accessibilityRole="header" style={styles.title}>See how much you scroll.</Text>
              <Text style={styles.subtitle}>Count the Instagram Reels you watch each day.</Text>
            </View>
            <View style={styles.actions}>
              {ReelTracker && <ActionButton title="Set up tracking" dark primary onPress={() => setSetup(true)} />}
              <ActionButton title="Explore first" dark quiet={!!ReelTracker} primary={!ReelTracker} onPress={enterApp} />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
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
  wordmark: { color: colors.text, fontSize: 25, fontWeight: '800', textAlign: 'center' },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 10, gap: 12 },
  logo: { width: 208, height: 208, borderRadius: 104, maxWidth: '100%' },
  title: { color: colors.text, textAlign: 'center', fontSize: 39, fontWeight: '800', letterSpacing: -1.2 },
  subtitle: { color: colors.secondaryText, textAlign: 'center', fontSize: 18, lineHeight: 26, maxWidth: 300 },
  actions: { gap: 8 },
});
