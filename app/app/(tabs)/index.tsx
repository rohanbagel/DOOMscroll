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
import ReelTracker from '@/modules/reel-tracker';

type TrackerReading = {
  count: number;
  enabled: boolean;
};

export default function TrackerScreen() {
  const colors = Colors[useColorScheme()];
  const [reading, setReading] = useState<TrackerReading | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  const [settingsFailed, setSettingsFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const tracker = ReelTracker;
      if (!tracker) return;

      const refresh = () => {
        try {
          setReading({
            count: tracker.getTodayReelCount(),
            enabled: tracker.isAccessibilityEnabled(),
          });
          setReadFailed(false);
        } catch {
          setReading(null);
          setReadFailed(true);
        }
      };

      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      return () => subscription.remove();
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
  } else if (readFailed) {
    status = 'Tracking status unavailable';
    detail = 'DOOMscroll could not read the tracking service.';
  } else if (reading) {
    status = reading.enabled ? 'Tracking is on' : 'Tracking is off';
    if (!reading.enabled) {
      detail = 'Enable DOOMscroll in Android accessibility settings to count Instagram Reels.';
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}>
      <View style={styles.countSection}>
        <Text accessibilityRole="header" style={[styles.label, { color: colors.secondaryText }]}>
          Reels counted
        </Text>
        <Text
          accessibilityLabel={reading ? undefined : 'Reel count unavailable'}
          style={[styles.count, { color: colors.accent }]}>
          {reading ? reading.count.toLocaleString() : '—'}
        </Text>
      </View>

      <View style={[styles.statusSection, { borderTopColor: colors.border }]}>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 40,
  },
  countSection: {
    gap: 4,
    paddingBottom: 24,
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
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 24,
    gap: 18,
  },
  statusText: {
    gap: 6,
  },
  status: {
    fontSize: 22,
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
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
});
