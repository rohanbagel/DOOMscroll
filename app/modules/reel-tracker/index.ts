import { requireNativeModule } from 'expo';

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
}

export default requireNativeModule<ReelTrackerModuleType>('ReelTracker');
