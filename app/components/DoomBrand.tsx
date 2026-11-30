import { Image, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export function DoomBrand({ centered = false }: { centered?: boolean }) {
  const colors = Colors[useColorScheme()];

  return (
    <View style={[styles.wordmark, centered && styles.centered]}>
      <Image
        source={require('../assets/images/doom-logo.png')}
        style={[styles.mark, centered && styles.heroMark]}
        resizeMode="contain"
        accessible={false}
      />
      <Text accessibilityRole="header" style={[styles.name, centered && styles.heroName, { color: colors.text }]}>
        DOOMscroll
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  centered: { justifyContent: 'center' },
  mark: { width: 48, height: 48 },
  heroMark: { width: 56, height: 56 },
  name: { flexShrink: 1, fontSize: 23, fontWeight: '700', letterSpacing: -0.6 },
  heroName: { fontSize: 26 },
});
