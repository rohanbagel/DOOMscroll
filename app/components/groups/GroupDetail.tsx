import { StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import type { ReelGroup } from '@/lib/groups/model';
import { useGroupBoard } from '@/lib/groups/useGroupBoard';

import { GroupButton, GroupMessage } from './GroupControls';
import { GroupInvite } from './GroupInvite';
import { GroupRanking } from './GroupRanking';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function GroupDetail({ group }: { group: ReelGroup }) {
  const colors = Colors[useColorScheme()];
  const { scores, date, loading, error, syncFailed, refresh } = useGroupBoard(group.id);

  return (
    <View style={styles.detail}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{group.name}</Text>
      <GroupInvite group={group} />
      <View style={styles.board}>
        <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Today’s rankings</Text>
        <GroupMessage>{dateFormat.format(new Date(`${date}T00:00:00Z`))} · Phone’s local date</GroupMessage>
        {loading && <GroupMessage announce>Refreshing rankings…</GroupMessage>}
        {error && <GroupMessage announce>{error}</GroupMessage>}
        {syncFailed && !error && <GroupMessage announce>Your count could not sync. Refresh to try again.</GroupMessage>}
        {scores && scores.length > 0 && <GroupRanking scores={scores} />}
        {scores?.length === 0 && <GroupMessage>No members to display.</GroupMessage>}
        <View style={styles.actions}>
          <GroupButton title="Refresh rankings" disabled={loading} onPress={() => void refresh()} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  detail: { gap: 16 },
  title: { fontSize: 27, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  board: { gap: 8 },
  actions: { alignItems: 'flex-start' },
});
