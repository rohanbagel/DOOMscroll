import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { readBoard } from './api';
import { type GroupMemberScore, localCalendarDate } from './model';
import { syncDailyTotal } from './sync';

type Reading = {
  groupId: string;
  date: string;
  scores: GroupMemberScore[];
};

export function useGroupBoard(groupId: string) {
  const [date, setDate] = useState(localCalendarDate);
  const [reading, setReading] = useState<Reading>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncFailed, setSyncFailed] = useState(false);
  const request = useRef(0);
  const lastDate = useRef(date);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    const today = localCalendarDate();
    lastDate.current = today;
    setDate(today);
    setLoading(true);
    setError(null);

    try {
      const synced = await syncDailyTotal(today).then(() => true, () => false);
      if (id !== request.current) return;
      setSyncFailed(!synced);
      const scores = await readBoard(groupId, today);
      if (id === request.current) setReading({ groupId, date: today, scores });
    } catch {
      if (id === request.current) setError('Could not refresh rankings. Check your connection and retry.');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [groupId]);

  useFocusEffect(useCallback(() => {
    void refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active' && localCalendarDate() !== lastDate.current) {
        void refresh();
      }
    }, 15_000);
    return () => {
      request.current += 1;
      subscription.remove();
      clearInterval(timer);
    };
  }, [refresh]));

  const scores = reading?.groupId === groupId && reading.date === date ? reading.scores : undefined;
  return { scores, date, loading, error, syncFailed, refresh };
}
