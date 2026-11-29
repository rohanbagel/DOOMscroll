import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export { ActionButton as GroupButton } from '@/components/ActionButton';

export function GroupMessage({ children, announce }: { children: ReactNode; announce?: boolean }) {
  const colors = Colors[useColorScheme()];
  return (
    <Text accessibilityLiveRegion={announce ? 'polite' : 'none'} style={[styles.message, { color: colors.secondaryText }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  message: { fontSize: 15, lineHeight: 22 },
});
