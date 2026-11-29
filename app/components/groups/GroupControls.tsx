import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export function GroupButton({ title, onPress, disabled, primary }: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  const colors = Colors[useColorScheme()];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? colors.accent : colors.background,
          borderColor: primary ? colors.accent : colors.border,
          opacity: disabled ? 0.55 : pressed ? 0.76 : 1,
        },
      ]}>
      <Text style={[styles.buttonText, { color: primary ? colors.actionText : colors.accent }]}>
        {title}
      </Text>
    </Pressable>
  );
}

export function GroupMessage({ children, announce }: { children: ReactNode; announce?: boolean }) {
  const colors = Colors[useColorScheme()];
  return (
    <Text accessibilityLiveRegion={announce ? 'polite' : 'none'} style={[styles.message, { color: colors.secondaryText }]}>
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 8,
  },
  buttonText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 15, lineHeight: 22 },
});
