export const appearanceOptions = ['system', 'light', 'dark'] as const;
export type Appearance = typeof appearanceOptions[number];

export function readAppearance(value: string | null): Appearance {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolveAppearance(preference: Appearance, system: string | null | undefined) {
  return preference === 'system' ? system === 'dark' ? 'dark' : 'light' : preference;
}
