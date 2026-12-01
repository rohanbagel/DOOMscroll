import { useColorScheme as useColorSchemeCore } from 'react-native';

import { resolveAppearance } from '@/lib/appearance';

import { useAppearancePreference } from './AppearanceProvider';

export const useColorScheme = () => {
  const coreScheme = useColorSchemeCore();
  return resolveAppearance(useAppearancePreference().preference, coreScheme);
};
