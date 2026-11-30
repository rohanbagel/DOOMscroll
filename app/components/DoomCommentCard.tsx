import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, touchTarget } from '@/constants/Layout';

export function DoomCommentCard({ remark, onDismiss }: { remark: string; onDismiss: () => void }) {
  const colors = Colors[useColorScheme()];

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function schedule() {
      const timeout = await AccessibilityInfo.getRecommendedTimeoutMillis(5000).catch(() => 5000);
      if (active) timer = setTimeout(onDismiss, Math.max(5000, timeout));
    }
    void schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [onDismiss, remark]);

  return (
    <Animated.View exiting={FadeOut.duration(220)}
      style={[styles.card, { backgroundColor: colors.background, borderColor: colors.border }]}>
      <View accessibilityLiveRegion="polite" style={styles.copy}>
        <Text style={[styles.name, { color: colors.text }]}>DOOM</Text>
        <Text style={[styles.remark, { color: colors.text }]}>{remark}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss DOOM’s remark"
        onPress={onDismiss} style={({ pressed }) => [styles.close, { opacity: pressed ? 0.55 : 1 }]}>
        <Text accessible={false} style={[styles.cross, { color: colors.text }]}>×</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, borderWidth: 1, borderRadius: radius.field, padding: 8 },
  copy: { flex: 1, gap: 4, padding: 8 },
  name: { fontSize: 14, fontWeight: '800' },
  remark: { fontSize: 16, lineHeight: 22 },
  close: { width: touchTarget, minHeight: touchTarget, alignItems: 'center', justifyContent: 'center' },
  cross: { fontSize: 28, lineHeight: 32 },
});
