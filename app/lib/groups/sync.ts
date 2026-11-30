import ReelTracker from '@/modules/reel-tracker';

import { accountUsername } from './account';
import { getGroupSession, writeDailyTotal } from './api';

let pendingSync: Promise<void> = Promise.resolve();

export function syncDailyTotal(date: string) {
  const tracker = ReelTracker;
  if (!tracker) return Promise.resolve();

  const sync = pendingSync.catch(() => undefined).then(async () => {
    if (!accountUsername(await getGroupSession())) return;
    const reading = tracker.getPersonalStats().days.find((day) => day.date === date);
    if (reading) await writeDailyTotal(date, reading.count);
  });

  pendingSync = sync;
  return sync;
}
