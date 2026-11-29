import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { formatReelDate, formatReelTotal, formatWeekRange, previousWeek } from '@/lib/reelHistory';
import type { ReelDay } from '@/modules/reel-tracker';

export function ReelHistory({ days }: { days: ReelDay[] }) {
  const colors = Colors[useColorScheme()];
  const [expanded, setExpanded] = useState(false);
  const week = previousWeek(days);
  const today = days[0];
  if (!today) return null;

  function openDay(date: string) {
    router.push({ pathname: '/activity', params: { date } });
  }

  return (
    <View style={styles.section}>
      {week && (
        <View style={[styles.panel, { borderColor: colors.border }]}>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)} style={({ pressed }) => [styles.summary, { opacity: pressed ? 0.7 : 1 }]}>
            <View style={styles.copy}>
              <Text style={[styles.label, { color: colors.text }]}>Previous week</Text>
              <Text style={{ color: colors.secondaryText }}>{formatWeekRange(week[0].date, week[6].date)}</Text>
            </View>
            <Text style={[styles.count, { color: colors.accent }]}>
              {formatReelTotal(week.reduce((total, day) => total + day.count, 0))}
            </Text>
            <SymbolView accessible={false}
              name={expanded
                ? { ios: 'chevron.up', android: 'expand_less', web: 'expand_less' }
                : { ios: 'chevron.down', android: 'expand_more', web: 'expand_more' }}
              tintColor={colors.secondaryText} size={20} />
          </Pressable>
          {expanded && week.map((day) => (
            <Pressable accessibilityRole="button" key={day.date} onPress={() => openDay(day.date)}
              accessibilityLabel={`${formatReelDate(day.date)}, ${formatReelTotal(day.count)}`}
              accessibilityHint="Opens hourly activity"
              style={({ pressed }) => [styles.day, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
              <Text style={[styles.copy, styles.dayLabel, { color: colors.text }]}>{formatReelDate(day.date)}</Text>
              <Text style={[styles.count, { color: colors.accent }]}>{day.count.toLocaleString()}</Text>
              <SymbolView accessible={false} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                tintColor={colors.secondaryText} size={18} />
            </Pressable>
          ))}
        </View>
      )}
      <Pressable accessibilityRole="button" onPress={() => openDay(today.date)}
        style={({ pressed }) => [styles.panel, styles.summary, { borderColor: colors.border, opacity: pressed ? 0.7 : 1 }]}>
        <View style={styles.copy}>
          <Text style={[styles.label, { color: colors.text }]}>Hourly activity</Text>
          <Text style={{ color: colors.secondaryText }}>Today</Text>
        </View>
        <SymbolView accessible={false} name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          tintColor={colors.secondaryText} size={20} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  panel: { borderWidth: 1, borderRadius: 18 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64, padding: 14 },
  copy: { flex: 1, gap: 4 },
  label: { fontSize: 17, fontWeight: '700' },
  day: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, padding: 14, borderTopWidth: StyleSheet.hairlineWidth },
  dayLabel: { fontSize: 15 },
  count: { flexShrink: 1, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
