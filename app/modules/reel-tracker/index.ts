import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

interface ReelTrackerModuleType {
  isAccessibilityEnabled(): boolean;
  openAccessibilitySettings(): void;
  getTodayReelCount(): number;
  resetTodayReelCount(): void;
}

const ReelTracker =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<ReelTrackerModuleType>('ReelTracker')
    : null;

export default ReelTracker;
