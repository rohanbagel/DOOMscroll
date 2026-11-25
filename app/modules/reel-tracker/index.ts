import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export interface PersonalStats {
  days: { date: string; count: number }[];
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
