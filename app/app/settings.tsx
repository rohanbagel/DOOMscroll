import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/ActionButton';
import { AppearanceSetting } from '@/components/AppearanceSetting';
import { DoomSpot, useDoomMotion, useDoomStackBack } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { compactScreen, radius } from '@/constants/Layout';
import { commentaryEnabled, setCommentaryEnabled } from '@/lib/doomCommentary';
import { useTrackingAccess } from '@/lib/useTrackingAccess';

export default function SettingsScreen() {
  const colors = Colors[useColorScheme()];
  const compact = useCompactViewport();
  const { run } = useDoomMotion();
  useDoomStackBack();
  const { available, enabled, status, unavailable, open, openingFailed } = useTrackingAccess();
  const [remarks, setRemarks] = useState<boolean>();
  const [savingRemarks, setSavingRemarks] = useState(false);
  const [remarksError, setRemarksError] = useState(false);

  useEffect(() => {
    let mounted = true;
    void commentaryEnabled().then((value) => {
      if (mounted) setRemarks(value);
    }).catch(() => {
      if (mounted) setRemarksError(true);
    });
    return () => { mounted = false; };
  }, []);

  async function changeRemarks(value: boolean) {
    setSavingRemarks(true);
    setRemarksError(false);
    try {
      await setCommentaryEnabled(value);
      setRemarks(value);
    } catch {
      setRemarksError(true);
    } finally {
      setSavingRemarks(false);
    }
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView bounces={false} contentContainerStyle={[styles.content, compact && compactScreen]}>
        <AppearanceSetting />
        <View style={[styles.panel, compact && styles.compactPanel, { backgroundColor: colors.accentSurface }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Reel tracking</Text>
          <Text accessibilityLiveRegion="polite" style={[styles.status, { color: colors.accent }]}>{status}</Text>
          {!available && <Text style={[styles.body, { color: colors.secondaryText }]}>{unavailable}</Text>}
          {available && (enabled ? (
            <ActionButton title="Open Android Accessibility settings" onPress={open} />
          ) : (
            <ActionButton title="Set up tracking" primary
              onPress={() => run(() => router.push('/tracking-setup'), { to: '/tracking-setup' })} />
          ))}
          {openingFailed && (
            <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.text }]}>
              Couldn’t open Android Settings. Try again or open Accessibility from the Settings app.
            </Text>
          )}
        </View>
        <View style={[styles.section, compact && styles.compactPanel, { borderColor: colors.border }]}>
          <View style={styles.settingRow}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>DOOM’s commentary</Text>
            <Switch accessibilityLabel="DOOM’s commentary" value={remarks ?? true}
              disabled={savingRemarks || remarks === undefined}
              onValueChange={(value) => void changeRemarks(value)} />
          </View>
          {remarksError && <Text accessibilityLiveRegion="polite" style={{ color: colors.text }}>
            Could not update commentary settings.
          </Text>}
        </View>
        <View style={[styles.section, compact && styles.compactPanel, { borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Privacy</Text>
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Android Accessibility detects Reels as you watch. Android backups exclude your local Reel history.
          </Text>
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Group members see your display name and synced daily total. Leaving removes your shared totals from that group.
          </Text>
        </View>
        <DoomSpot name="/settings" width={compact ? 88 : 145} style={styles.doom} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 560, alignSelf: 'center', padding: 24, gap: 28 },
  panel: { padding: 20, borderRadius: radius.panel, gap: 12 },
  doom: { alignSelf: 'flex-end' },
  section: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.panel, padding: 20, gap: 10 },
  compactPanel: { padding: 12, gap: 8 },
  title: { fontSize: 23, fontWeight: '800' },
  status: { fontSize: 17, fontWeight: '700' },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingTitle: { flex: 1, fontSize: 17, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
});
