import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot, useDoomStackBack } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { compactScreen, radius } from '@/constants/Layout';
import { formatReelDate, formatReelHour, formatReelTotal } from '@/lib/reelHistory';
import ReelTracker, { type ReelDay } from '@/modules/reel-tracker';

function hourRange(hour: number) {
  return `${formatReelHour(hour)}–${formatReelHour(hour + 1)}`;
}

export default function ActivityScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const colors = Colors[useColorScheme()];
  const { width, fontScale } = useWindowDimensions();
  const compact = useCompactViewport();
  const ticks = width < 360 || fontScale >= 1.35 ? [0, 12] : [0, 6, 12, 18];
  useDoomStackBack();
  const [day, setDay] = useState<ReelDay | null>();
  const [expandedDate, setExpandedDate] = useState<string>();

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
  const expanded = expandedDate !== undefined && expandedDate === date;
  const hours = currentDay?.hours;
  const peak = hours ? Math.max(...hours) : 0;
  const recorded = hours?.reduce((sum, count) => sum + count, 0) ?? 0;
  const busiest = peak > 0
    ? hours?.flatMap((count, hour) => count === peak ? [hour] : []) ?? []
    : [];

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView bounces={false} contentContainerStyle={[styles.content, compact && compactScreen]}>
        {currentDay ? (
          <>
            <Text accessibilityRole="header" style={[styles.date, { color: colors.text }]}>{formatReelDate(currentDay.date)}</Text>
            <View style={[styles.panel, compact && styles.compactPanel, { borderColor: colors.border, backgroundColor: colors.accentSurface }]}>
              <View style={styles.summary}>
                <Text style={[styles.total, compact && styles.compactTotal, { color: colors.text }]}>{formatReelTotal(currentDay.count)}</Text>
                {busiest.length > 0 && (
                  <Text style={[styles.body, { color: colors.text }]}>
                    {busiest.length === 1
                      ? `Most active: ${hourRange(busiest[0])} · ${formatReelTotal(peak)}`
                      : `${busiest.length} hours tied for most active · ${formatReelTotal(peak)} each`}
                  </Text>
                )}
              </View>
              {peak > 0 && <DoomSpot name="/activity" pose="chart" width={compact ? 96 : 120} />}
            </View>
            {hours && peak > 0 ? (
              <>
                <Animated.View entering={FadeIn.duration(260)}
                  accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <View style={[styles.graph, compact && styles.compactGraph, { borderColor: colors.border }]}>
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
                {recorded < currentDay.count && (
                  <Text style={[styles.body, { color: colors.secondaryText }]}>
                    Hourly data is available for {formatReelTotal(recorded)} from this day.
                  </Text>
                )}
                <ActionButton title={expanded ? 'Hide hourly breakdown' : 'Show hourly breakdown'} expanded={expanded}
                  onPress={() => setExpandedDate(expanded ? undefined : date)} />
                {expanded && <View>
                  {hours.map((count, hour) => count > 0 && (
                    <View key={hour} style={[styles.row, { borderColor: colors.border }]}
                      accessible accessibilityLabel={`${hourRange(hour)}, ${formatReelTotal(count)}`}>
                      <Text style={[styles.body, { color: colors.text }]}>{hourRange(hour)}</Text>
                      <Text style={[styles.body, { color: count === peak ? colors.accent : colors.secondaryText }]}>{formatReelTotal(count)}</Text>
                    </View>
                  ))}
                </View>}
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
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.panel, padding: 16, gap: 8,
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  compactPanel: { padding: 12 },
  summary: { flexGrow: 1, flexShrink: 1, flexBasis: 140, gap: 4 },
  total: { fontSize: 37, fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontVariant: ['tabular-nums'] },
  compactTotal: { fontSize: 32 },
  doom: { alignSelf: 'flex-end' },
  body: { fontSize: 16, lineHeight: 23 },
  graph: { height: 128, flexDirection: 'row', gap: 3, borderBottomWidth: StyleSheet.hairlineWidth },
  compactGraph: { height: 104 },
  column: { flex: 1, justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  axis: { flexDirection: 'row', marginTop: 6 },
  tick: { fontSize: 12 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
