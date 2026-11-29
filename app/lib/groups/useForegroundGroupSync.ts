import { useEffect } from 'react';
import { AppState } from 'react-native';

import { supabase } from '../supabase';
import { localCalendarDate } from './model';
import { syncDailyTotal } from './sync';

export function useForegroundGroupSync() {
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;

    function onAppState(state: string) {
      if (state === 'active') {
        void client.auth.startAutoRefresh();
        // The Groups tab surfaces failures and provides a manual retry.
        void syncDailyTotal(localCalendarDate()).catch(() => undefined);
      } else {
        void client.auth.stopAutoRefresh();
      }
    }

    onAppState(AppState.currentState ?? 'active');
    const subscription = AppState.addEventListener('change', onAppState);
    return () => {
      subscription.remove();
      void client.auth.stopAutoRefresh();
    };
  }, []);
}
