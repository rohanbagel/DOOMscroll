import { Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';
import { appearanceOptions } from '@/lib/appearance';

import { useAppearancePreference } from './AppearanceProvider';
import { useColorScheme } from './useColorScheme';

const labels = { system: 'System', light: 'Light', dark: 'Dark' };

export function AppearanceSetting() {
  const colors = Colors[useColorScheme()];
  const { preference, setPreference, saveFailed } = useAppearancePreference();

  return (
    <View style={[styles.panel, { borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Appearance</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Appearance" style={styles.options}>
        {appearanceOptions.map((option) => {
          const checked = preference === option;
          return (
            <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked }}
              onPress={() => setPreference(option)}
              style={({ pressed }) => [styles.option, {
                opacity: pressed ? 0.75 : 1,
                backgroundColor: checked ? colors.accentSurface : colors.background,
                borderColor: checked ? colors.accent : colors.border,
              }]}>
              <Text style={[styles.label, { color: checked ? colors.accent : colors.text }]}>{labels[option]}</Text>
            </Pressable>
          );
        })}
      </View>
      {saveFailed && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
        Could not save appearance. Select it again to retry.
      </Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 12, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  title: { fontSize: 20, fontWeight: '700' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexGrow: 1, minHeight: 48, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 10 },
  label: { fontWeight: '600', fontSize: 15 },
});
