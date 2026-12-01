import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  AppState,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomCommentCard } from '@/components/DoomCommentCard';
import { DoomSpot, useDoomMotion } from '@/components/DoomMotion';
import { ReelHistory } from '@/components/ReelHistory';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { compactScreen, radius } from '@/constants/Layout';
import { claimDoomComment } from '@/lib/doomCommentary';
import { doomMilestone, type DoomComment } from '@/lib/doomMilestones';
import { formatReelDate, formatReelTotal } from '@/lib/reelHistory';
import ReelTracker, { type PersonalStats } from '@/modules/reel-tracker';

type TrackerReading = {
  stats: PersonalStats | null;
  enabled: boolean | null;
};

export default function TrackerScreen() {
  const colors = Colors[useColorScheme()];
  const { run } = useDoomMotion();
  const { width, fontScale } = useWindowDimensions();
  const compact = useCompactViewport();
  const [reading, setReading] = useState<TrackerReading | null>(null);
  const [comment, setComment] = useState<DoomComment>();
  const dismissComment = useCallback(() => setComment(undefined), []);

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
      detail = 'Enable Accessibility to count Reels as you watch.';
    }
  }

  const [today, ...history] = reading?.stats?.days ?? [];
  const showTodayCount = today && (reading?.enabled === true || today.count > 0);
  const legacyCount = reading?.stats?.legacyCount ?? 0;
  const commentDate = showTodayCount ? today.date : undefined;
  const milestone = showTodayCount ? doomMilestone(today.count) : undefined;

  useFocusEffect(useCallback(() => {
    let focused = true;
    function isVisible() {
      return focused && AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    }
    function check() {
      if (!commentDate || milestone === undefined || !isVisible()) return;
      void claimDoomComment(commentDate, milestone, isVisible).then((next) => {
        if (next && isVisible()) setComment(next);
      }).catch(() => undefined);
    }
    check();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
      else dismissComment();
    });
    return () => {
      focused = false;
      subscription.remove();
      dismissComment();
    };
  }, [commentDate, milestone, dismissComment]));

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      bounces={false}
      contentContainerStyle={[styles.content, compact && compactScreen]}>
      <View style={[styles.countSection, compact && styles.compactPanel, { borderColor: colors.border, backgroundColor: colors.accentSurface }]}>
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
        <View style={[styles.countRow, (compact || fontScale >= 1.35) && styles.compactCountRow]}>
          <Text
            accessibilityLabel={showTodayCount ? formatReelTotal(today.count) : 'Reel count unavailable'}
            style={[styles.count, compact && styles.compactCount, { color: colors.text }]}>
            {showTodayCount ? today.count.toLocaleString() : '—'}
          </Text>
          <DoomSpot name="/" pose="phone" width={Math.min(162, width * (compact ? 0.32 : 0.39))} />
        </View>
        {comment && <DoomCommentCard remark={comment.remark} onDismiss={dismissComment} />}
        {reading?.stats === null ? (
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Could not load reel counts.
          </Text>
        ) : null}
      </View>

      <View style={[styles.statusSection, styles.statusPanel, compact && styles.compactPanel, { borderColor: colors.border }]}>
        <View accessibilityLiveRegion="polite" style={styles.statusText}>
          <Text accessibilityRole="header" style={[styles.status, { color: colors.text }]}>
            {status}
          </Text>
          {detail ? <Text style={[styles.body, { color: colors.secondaryText }]}>{detail}</Text> : null}
        </View>
        {ReelTracker && reading && reading.enabled !== true && (
          <View style={styles.action}>
            <ActionButton title="Set up tracking" primary
              onPress={() => run(() => router.push('/tracking-setup'), { to: '/tracking-setup' })} />
          </View>
        )}
      </View>

      {reading?.stats?.historyDays ? (
        <ReelHistory days={reading.stats.historyDays} />
      ) : history.length > 0 ? (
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
          style={[styles.splitRow, styles.legacyRow, { borderColor: colors.border, backgroundColor: colors.accentSurface }]}>
          <Text style={[styles.body, { color: colors.secondaryText }]}>Undated reels</Text>
          <Text style={[styles.rowCount, { color: colors.text }]}>{legacyCount.toLocaleString()}</Text>
        </View>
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
    paddingVertical: 24,
    gap: 24,
  },
  countSection: {
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 2,
  },
  compactPanel: { padding: 12 },
  compactCount: { fontSize: 62 },
  countRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  compactCountRow: { flexWrap: 'wrap', alignItems: 'center' },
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
    flexShrink: 1,
    fontSize: 82,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  statusPanel: { borderWidth: 1, borderRadius: radius.panel, padding: 16 },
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
  action: { alignSelf: 'flex-start' },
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
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.panel,
    padding: 16,
  },
  rowCount: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});
