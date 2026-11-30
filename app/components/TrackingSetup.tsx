import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton } from '@/components/ActionButton';
import { DoomSpot } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, spacing } from '@/constants/Layout';
import { useTrackingAccess } from '@/lib/useTrackingAccess';

export function TrackingSetup({ onDone, dark }: { onDone: () => void; dark?: boolean }) {
  const path = usePathname();
  const scheme = useColorScheme();
  const colors = Colors[dark ? 'dark' : scheme];
  const { enabled, available, status, unavailable, open, openingFailed } = useTrackingAccess();

  return (
    <>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {enabled ? 'You’re ready to track' : 'Set up Reel tracking'}
        </Text>
        <Text style={[styles.body, { color: colors.secondaryText }]}>
          {enabled
            ? 'Your daily Reel count will appear on Today as you watch.'
            : 'DOOMscroll needs Android Accessibility access to detect Instagram Reels and count them as you watch.'}
        </Text>
      </View>
      <View style={[styles.panel, { backgroundColor: colors.accentSurface }]}>
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: colors.accent }]}>{status}</Text>
        <Text style={[styles.body, { color: colors.text }]}>
          {!available ? unavailable : enabled
            ? 'You can turn tracking off anytime in Android Accessibility settings.'
            : 'Open Android Settings, select DOOMscroll under installed services, and turn it on.'}
        </Text>
        {!enabled && available && (
          <Text style={[styles.body, { color: colors.secondaryText }]}>
            Return here to confirm that tracking is on.
          </Text>
        )}
      </View>
      {!enabled && available && (
        <Text style={[styles.body, { color: colors.secondaryText }]}>
          DOOMscroll detects when the full-screen Instagram Reels viewer is open. Hourly activity stays on this device.
        </Text>
      )}
      {openingFailed && (
        <Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.text }]}>
          Couldn’t open Android Settings. Try again or open Accessibility from the Settings app.
        </Text>
      )}
      <DoomSpot name={path} pose={enabled ? 'phone' : 'seated'} width={144}
        style={styles.doom} />
      <View style={styles.actions}>
        {available && !enabled && (
          <ActionButton title="Open Android Settings" onPress={open} primary dark={dark} />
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
  doom: { alignSelf: 'flex-end' },
  status: { fontSize: 17, fontWeight: '700' },
  actions: { marginTop: 'auto', paddingTop: 4, gap: 6 },
});
