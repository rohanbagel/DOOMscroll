import { usePathname } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { radius, spacing } from '@/constants/Layout';
import { useTrackingAccess } from '@/lib/useTrackingAccess';

export function TrackingSetup({ onDone, dark }: { onDone: () => void; dark?: boolean }) {
  const path = usePathname();
  const scheme = useColorScheme();
  const colors = Colors[dark ? 'dark' : scheme];
  const compact = useCompactViewport();
  const { enabled, available, status, unavailable, open, openingFailed } = useTrackingAccess();
  const [showRestrictedHelp, setShowRestrictedHelp] = useState(false);
  const canShowRestrictedHelp = available && !enabled && Platform.OS === 'android' && Platform.Version >= 33;

  return (
    <>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {enabled ? 'You’re ready to track' : 'Set up Reel tracking'}
        </Text>
        <Text style={[styles.body, { color: colors.secondaryText }]}>
          {enabled
            ? 'Your daily Reel count will appear on Today as you watch.'
            : 'Enable Android Accessibility to count full-screen Instagram Reels as you watch.'}
        </Text>
      </View>
      <View style={[styles.panel, compact && styles.compactPanel, { backgroundColor: colors.accentSurface }]}>
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: colors.accent }]}>{status}</Text>
        <Text style={[styles.body, { color: colors.text }]}>
          {!available ? unavailable : enabled
            ? 'You can turn tracking off anytime in Android Accessibility settings.'
            : 'Select DOOMscroll under installed services, turn it on, then return here.'}
        </Text>
      </View>
      {!enabled && available && (
        <Text style={[styles.body, { color: colors.secondaryText }]}>
          Android backups exclude your local Reel history.
        </Text>
      )}
      {openingFailed && (
        <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.text }]}>
          Couldn’t open Android Settings. Try again or open Accessibility from the Settings app.
        </Text>
      )}
      <DoomSpot name={path} pose={enabled ? 'phone' : 'seated'} width={compact ? 88 : 144}
        style={styles.doom} />
      <View style={[styles.actions, compact && styles.compactActions]}>
        {available && !enabled && (
          <ActionButton title="Open Android Settings" onPress={open} primary dark={dark} />
        )}
        {canShowRestrictedHelp && (
          <>
            <ActionButton title="Seeing ‘Restricted setting’?" quiet dark={dark}
              expanded={showRestrictedHelp} onPress={() => setShowRestrictedHelp(!showRestrictedHelp)} />
            {showRestrictedHelp && (
              <Text style={[styles.body, { color: colors.secondaryText }]}>
                If you trust your download, open Settings → Apps → DOOMscroll → More (⋮) →
                {' Allow restricted settings. Then return here and enable DOOMscroll in Accessibility.'}
              </Text>
            )}
          </>
        )}
        <ActionButton title={enabled ? 'Continue' : 'Continue without tracking'} onPress={onDone}
          primary={!!enabled || !available} quiet={available && !enabled} dark={dark} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 8 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8 },
  body: { fontSize: 16, lineHeight: 23 },
  panel: { padding: spacing.lg, borderRadius: radius.panel, gap: spacing.sm },
  compactPanel: { padding: spacing.md },
  doom: { alignSelf: 'flex-end' },
  status: { fontSize: 17, fontWeight: '700' },
  actions: { marginTop: 'auto', paddingTop: 4, gap: 6 },
  compactActions: { marginTop: 0 },
});
