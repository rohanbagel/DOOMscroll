import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DoomSpot, useDoomStackBack } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius } from '@/constants/Layout';
import { formatReelDate, formatReelHour, formatReelTotal } from '@/lib/reelHistory';
import ReelTracker, { type ReelDay } from '@/modules/reel-tracker';

function hourRange(hour: number) {
  return `${formatReelHour(hour)}–${formatReelHour(hour + 1)}`;
}

export default function ActivityScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const colors = Colors[useColorScheme()];
  const { width, fontScale } = useWindowDimensions();
  const compact = width < 360 || fontScale >= 1.35;
  const ticks = compact ? [0, 12] : [0, 6, 12, 18];
  useDoomStackBack();
  const [day, setDay] = useState<ReelDay | null>();

  useFocusEffect(useCallback(() => {
    function refresh() {
      try {
        const stats = ReelTracker?.getPersonalStats();
        const days = stats?.historyDays ?? stats?.days;
        setDay(days?.find((entry) => entry.date === date) ?? null);
      } catch {
        setDay(null);
      }
    }
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [date]));

  const currentDay = day?.date === date ? day : undefined;
  const hours = currentDay?.hours;
  const peak = hours ? Math.max(...hours) : 0;
  const recorded = hours?.reduce((sum, count) => sum + count, 0) ?? 0;
  const busiest = peak > 0
    ? hours?.flatMap((count, hour) => count === peak ? [hour] : []) ?? []
    : [];

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.content}>
        {currentDay ? (
          <>
            <Text accessibilityRole="header" style={[styles.date, { color: colors.text }]}>{formatReelDate(currentDay.date)}</Text>
            <View style={[styles.panel, { borderColor: colors.border, backgroundColor: colors.accentSurface }]}>
              <Text style={[styles.total, { color: colors.text }]}>{formatReelTotal(currentDay.count)}</Text>
              {busiest.length > 0 && (
                <Text style={[styles.body, { color: colors.text }]}>
                  {busiest.length === 1
                    ? `Most active: ${hourRange(busiest[0])}`
                    : `${busiest.length} hours tied for most active`}
                </Text>
              )}
            </View>
            {hours && peak > 0 ? (
              <>
                <Animated.View entering={FadeIn.duration(260)}
                  accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[styles.graph, { borderColor: colors.border }]}>
                    {hours.map((count, hour) => (
                      <View key={hour} style={styles.column}>
                        <View style={[styles.bar, {
                          height: count ? `${Math.max(3, (count / peak) * 100)}%` : 2,
                          backgroundColor: count === peak ? colors.accent : count ? colors.secondaryText : colors.border,
                        }]} />
                      </View>
                    ))}
                  </View>
                  <View style={styles.axis}>
                    {ticks.map((hour) => (
                      <Text key={hour} style={[styles.tick, { width: `${100 / ticks.length}%`, color: colors.secondaryText }]}>{formatReelHour(hour)}</Text>
                    ))}
                  </View>
                </Animated.View>
                <View style={[styles.peak, compact && styles.compactPeak, { borderColor: colors.border }]}>
                  <View style={styles.peakCopy}>
                    <Text style={[styles.peakTime, { color: colors.text }]}>
                      {busiest.length === 1 ? formatReelHour(busiest[0]) : 'Peak activity'}
                    </Text>
                    <Text style={[styles.body, { color: colors.secondaryText }]}>{formatReelTotal(peak)}</Text>
                  </View>
                  <DoomSpot name="/activity" pose="chart" width={compact ? 96 : 140} />
                </View>
                {recorded < currentDay.count && (
                  <Text style={[styles.body, { color: colors.secondaryText }]}>
                    Hourly data is available for {formatReelTotal(recorded)} from this day.
                  </Text>
                )}
                <View>
                  <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Reels by hour</Text>
                  {hours.map((count, hour) => count > 0 && (
                    <View key={hour} style={[styles.row, { borderColor: colors.border }]}
                      accessible accessibilityLabel={`${hourRange(hour)}, ${formatReelTotal(count)}`}>
                      <Text style={[styles.body, { color: colors.text }]}>{hourRange(hour)}</Text>
                      <Text style={[styles.body, { color: count === peak ? colors.accent : colors.secondaryText }]}>{formatReelTotal(count)}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : (
              <>
                <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Reels by hour</Text>
                <Text style={[styles.body, { color: colors.secondaryText }]}>
                  {currentDay.count === 0
                    ? 'No Reels were recorded for this day.'
                    : 'Hourly activity is available for Reels counted after hourly tracking was added.'}
                </Text>
                <DoomSpot name="/activity" style={styles.doom} />
              </>
            )}
          </>
        ) : (
          <>
            <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.secondaryText }]}>
              {day === undefined ? 'Loading activity…' : 'Activity is unavailable for this day.'}
            </Text>
            <DoomSpot name="/activity" style={styles.doom} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 24, gap: 20 },
  date: { fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.panel, padding: 16, gap: 4 },
  total: { fontSize: 37, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontVariant: ['tabular-nums'] },
  peak: { flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: StyleSheet.hairlineWidth },
  compactPeak: { flexWrap: 'wrap', paddingVertical: 8 },
  peakCopy: { flex: 1, gap: 3 },
  peakTime: { fontSize: 29, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif' },
  doom: { alignSelf: 'flex-end' },
  body: { fontSize: 16, lineHeight: 23 },
  graph: { height: 128, flexDirection: 'row', gap: 3, borderBottomWidth: StyleSheet.hairlineWidth },
  column: { flex: 1, justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  axis: { flexDirection: 'row', marginTop: 6 },
  tick: { fontSize: 12 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
