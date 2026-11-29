import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export type ReelDay = { date: string; count: number; hours?: number[] | null };

export interface PersonalStats {
  days: ReelDay[];
  historyDays?: ReelDay[];
  legacyCount: number;
}

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
  getPersonalStats(): PersonalStats;
}

const ReelTracker =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<ReelTrackerModuleType>('ReelTracker')
    : null;

export default ReelTracker;
