import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState, Platform } from 'react-native';

import ReelTracker from '@/modules/reel-tracker';

export function useTrackingAccess() {
  const [enabled, setEnabled] = useState<boolean | null>();
  const [openingFailed, setOpeningFailed] = useState(false);

  useFocusEffect(useCallback(() => {
    if (!ReelTracker) return;
    const tracker = ReelTracker;
    function refresh() {
      try {
        const active = tracker.isAccessibilityEnabled();
        setEnabled(active);
        if (active) setOpeningFailed(false);
      } catch {
        setEnabled(null);
      }
    }
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, []));

  function open() {
    if (!ReelTracker) return;
    try {
      ReelTracker.openAccessibilitySettings();
      setOpeningFailed(false);
    } catch {
      setOpeningFailed(true);
    }
  }

  const status = !ReelTracker ? 'Tracking unavailable'
    : enabled === undefined ? 'Checking tracking…'
      : enabled === null ? 'Tracking status unavailable'
        : enabled ? 'Tracking is on' : 'Tracking is off';

  const unavailable = Platform.OS !== 'android'
    ? 'Reel tracking is available on Android.'
    : 'Reel tracking requires the DOOMscroll Android build with the tracking service.';

  return { enabled, available: !!ReelTracker, status, unavailable, open, openingFailed };
}
