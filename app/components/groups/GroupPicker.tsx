import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, touchTarget } from '@/constants/Layout';
import type { ReelGroup } from '@/lib/groups/model';

export function GroupPicker({ groups, selectedId, onSelect, disabled }: {
  groups: ReelGroup[];
  selectedId?: string;
  onSelect: (id: string) => void;
  disabled: boolean;
}) {
  const colors = Colors[useColorScheme()];
  if (groups.length < 2) return null;
  return (
    <View accessibilityLabel="Your groups" style={styles.list}>
      {groups.map((group) => {
        const selected = group.id === selectedId;
        return (
          <Pressable
            key={group.id}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            disabled={disabled}
            onPress={() => onSelect(group.id)}
            style={({ pressed }) => [styles.item, {
              borderColor: selected ? colors.accent : colors.border,
              backgroundColor: selected ? colors.accentSurface : colors.background,
              opacity: pressed ? 0.75 : 1,
            }]}>
            <Text style={[styles.name, { color: selected ? colors.accent : colors.text }]}>{group.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { maxWidth: '100%', minHeight: touchTarget, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center',
    borderRadius: radius.button, borderWidth: 1 },
  name: { flexShrink: 1, fontWeight: '600', fontSize: 15 },
});
