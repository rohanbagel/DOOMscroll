import { requireNativeModule } from 'expo-modules-core';

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
}

export default requireNativeModule<ReelTrackerModuleType>('ReelTracker');
