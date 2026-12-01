export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  field: 12,
  button: 14,
  panel: 20,
} as const;

export const touchTarget = 48;

export const compactScreen = {
  paddingHorizontal: spacing.lg,
  paddingVertical: spacing.md,
  gap: spacing.md,
} as const;
