import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDoomStackBack } from '@/components/DoomMotion';
import { TrackingSetup } from '@/components/TrackingSetup';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { compactScreen } from '@/constants/Layout';

export default function TrackingSetupScreen() {
  const colors = Colors[useColorScheme()];
  const done = useDoomStackBack();
  const compact = useCompactViewport();

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView bounces={false} contentContainerStyle={[styles.content, compact && compactScreen]}>
        <TrackingSetup onDone={done} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', padding: 24, gap: 20 },
});
