import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, spacing, touchTarget } from '@/constants/Layout';

export function ActionButton({ title, onPress, disabled, primary, quiet, dark, expanded }: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  quiet?: boolean;
  dark?: boolean;
  expanded?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const scheme = useColorScheme();
  const colors = Colors[dark ? 'dark' : scheme];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? colors.accent : pressed || focused ? colors.accentSurface : 'transparent',
          borderColor: focused ? colors.text : quiet ? 'transparent' : primary ? colors.accent : colors.border,
          opacity: disabled ? 0.55 : pressed ? 0.76 : 1,
        },
      ]}>
      <Text style={[styles.label, { color: primary ? colors.actionText : colors.text }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: touchTarget,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.button,
  },
  label: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
