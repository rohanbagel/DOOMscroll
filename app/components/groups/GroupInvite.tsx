import { useState } from 'react';
import { Platform, Share, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius } from '@/constants/Layout';
import type { ReelGroup } from '@/lib/groups/model';

import { GroupButton, GroupMessage } from './GroupControls';

export function GroupInvite({ group }: { group: ReelGroup }) {
  const colors = Colors[useColorScheme()];
  const [failed, setFailed] = useState(false);
  const code = group.invite_code.toUpperCase();

  async function shareInvite() {
    setFailed(false);
    try {
      await Share.share({ message: `Join my DOOMscroll group “${group.name}” with code ${code}.` });
    } catch {
      setFailed(true);
    }
  }

  return (
    <View style={[styles.invite, { backgroundColor: colors.accentSurface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={[styles.label, { color: colors.secondaryText }]}>Invite code</Text>
          <Text selectable accessibilityLabel={`Invite code ${code.split('').join(' ')}`} style={[styles.code, { color: colors.text }]}>{code}</Text>
        </View>
        {Platform.OS !== 'web' && <GroupButton title="Share invite" onPress={() => void shareInvite()} />}
      </View>
      {failed && <GroupMessage announce>Sharing is unavailable. Select and copy the invite code above.</GroupMessage>}
    </View>
  );
}

const styles = StyleSheet.create({
  invite: { gap: 8, borderRadius: radius.panel, borderWidth: StyleSheet.hairlineWidth, padding: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  copy: { flexGrow: 1, flexShrink: 1, flexBasis: 104, gap: 2 },
  label: { fontWeight: '600', fontSize: 14 },
  code: { fontSize: 19, fontWeight: '700', letterSpacing: 1, fontVariant: ['tabular-nums'] },
});
