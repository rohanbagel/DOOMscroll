import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import ReelTracker, { type PersonalStats } from '@/modules/reel-tracker';

type TrackerReading = {
  stats: PersonalStats | null;
  enabled: boolean | null;
};

const reelDateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatReelDate(date: string) {
  return reelDateFormat.format(new Date(`${date}T00:00:00Z`));
}

export default function TrackerScreen() {
  const colors = Colors[useColorScheme()];
  const [reading, setReading] = useState<TrackerReading | null>(null);
  const [settingsFailed, setSettingsFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const tracker = ReelTracker;
      if (!tracker) return;

      let midnightTimer: ReturnType<typeof setTimeout> | undefined;

      const refreshAndSchedule = () => {
        clearTimeout(midnightTimer);
        const now = new Date();
        const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const untilMidnight = nextMidnight.getTime() - now.getTime();
        // Recheck the device date even if its clock or time zone changes while focused.
        midnightTimer = setTimeout(refreshAndSchedule, Math.min(untilMidnight, 60_000));

        let stats: PersonalStats | null;
        let enabled: boolean | null;
        try {
          stats = tracker.getPersonalStats();
        } catch {
          stats = null;
        }
        try {
          enabled = tracker.isAccessibilityEnabled();
        } catch {
          enabled = null;
        }
        setReading({ stats, enabled });
        if (enabled) setSettingsFailed(false);
      };

      if (AppState.currentState !== 'background' && AppState.currentState !== 'inactive') {
        refreshAndSchedule();
      }
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          refreshAndSchedule();
        } else {
          clearTimeout(midnightTimer);
        }
      });
      return () => {
        subscription.remove();
        clearTimeout(midnightTimer);
      };
    }, [])
  );

  function openSettings() {
    try {
      ReelTracker?.openAccessibilitySettings();
      setSettingsFailed(false);
    } catch {
      setSettingsFailed(true);
    }
  }

  let status = 'Checking tracking…';
  let detail = '';
  if (Platform.OS !== 'android') {
    status = 'Tracking unavailable';
    detail = 'Reel tracking is available on Android.';
  } else if (!ReelTracker) {
    status = 'Tracking unavailable';
    detail = 'Tracking requires a DOOMscroll Android build with the tracking service.';
  } else if (reading?.enabled === null) {
    status = 'Tracking status unavailable';
    detail = 'DOOMscroll could not read the tracking service.';
  } else if (reading) {
    status = reading.enabled ? 'Tracking is on' : 'Tracking is off';
    if (!reading.enabled) {
      detail = 'Enable DOOMscroll in Android accessibility settings to count Instagram Reels.';
    }
  }

  const [today, ...history] = reading?.stats?.days ?? [];
  const legacyCount = reading?.stats?.legacyCount ?? 0;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}>
      <View style={[styles.countSection, { backgroundColor: colors.accentSurface }]}>
        <View style={styles.splitRow}>
          <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>
            Reels today
          </Text>
          {today ? (
            <Text style={[styles.body, { color: colors.secondaryText }]}>
              {formatReelDate(today.date)}
            </Text>
          ) : null}
        </View>
        <Text
          accessibilityLabel={today ? undefined : 'Reel count unavailable'}
          style={[styles.count, { color: colors.accent }]}>
          {today ? today.count.toLocaleString() : '—'}
        </Text>
        {reading?.stats === null ? (
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Could not load reel counts.
          </Text>
        ) : null}
      </View>

      <View style={styles.statusSection}>
        <View accessibilityLiveRegion="polite" style={styles.statusText}>
          <Text accessibilityRole="header" style={[styles.status, { color: colors.text }]}>
            {status}
          </Text>
          {detail ? <Text style={[styles.body, { color: colors.secondaryText }]}>{detail}</Text> : null}
        </View>
        {ReelTracker ? (
          <Pressable
            accessibilityRole="button"
            onPress={openSettings}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: pressed ? colors.accentSurface : colors.accent },
            ]}>
            {({ pressed }) => (
              <Text style={[styles.buttonLabel, { color: pressed ? colors.accent : colors.actionText }]}>
                Open accessibility settings
              </Text>
            )}
          </Pressable>
        ) : null}
        {settingsFailed ? (
          <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.secondaryText }]}>
            Could not open Android accessibility settings.
          </Text>
        ) : null}
      </View>

      {history.length > 0 ? (
        <View>
          <Text accessibilityRole="header" style={[styles.historyTitle, { color: colors.text }]}>
            Previous 6 days
          </Text>
          {history.map(({ date, count }) => {
            const dateLabel = formatReelDate(date);
            const countLabel = count.toLocaleString();
            return (
              <View
                accessible
                accessibilityLabel={`${dateLabel}, ${countLabel} ${count === 1 ? 'reel' : 'reels'}`}
                key={date}
                style={[styles.splitRow, styles.historyRow, { borderColor: colors.border }]}>
                <Text style={[styles.body, { color: colors.secondaryText }]}>{dateLabel}</Text>
                <Text style={[styles.rowCount, { color: colors.text }]}>{countLabel}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {legacyCount > 0 ? (
        <View
          accessible
          accessibilityLabel={`Undated reels, ${legacyCount.toLocaleString()}`}
          style={[styles.splitRow, styles.legacyRow, { borderColor: colors.border }]}>
          <Text style={[styles.body, { color: colors.secondaryText }]}>Undated reels</Text>
          <Text style={[styles.rowCount, { color: colors.text }]}>{legacyCount.toLocaleString()}</Text>
        </View>
      ) : null}

      {ReelTracker ? (
        <Text style={[styles.body, { color: colors.secondaryText }]}>
          Your reel counts stay on this device.
        </Text>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 24,
  },
  countSection: {
    borderRadius: 14,
    padding: 20,
    gap: 2,
  },
  splitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  label: {
    fontSize: 17,
    fontWeight: '600',
  },
  count: {
    fontSize: 68,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  statusSection: {
    gap: 12,
  },
  statusText: {
    gap: 6,
  },
  status: {
    fontSize: 18,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  historyRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 9,
  },
  legacyRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 9,
  },
  rowCount: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
