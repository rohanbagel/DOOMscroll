import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { DoomSpot, useDoomMotion } from '@/components/DoomMotion';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { radius } from '@/constants/Layout';
import { leaveGroup } from '@/lib/groups/api';
import type { ReelGroup } from '@/lib/groups/model';
import { useGroupBoard } from '@/lib/groups/useGroupBoard';

import { GroupButton, GroupMessage } from './GroupControls';
import { GroupInvite } from './GroupInvite';
import { GroupRanking } from './GroupRanking';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export function GroupDetail({ group, onLeave }: { group: ReelGroup; onLeave: () => void }) {
  const colors = Colors[useColorScheme()];
  const { run } = useDoomMotion();
  const { fontScale } = useWindowDimensions();
  const compact = useCompactViewport();
  const smallMascot = compact || fontScale >= 1.35;
  const { scores, date, loading, error, syncFailed, refresh } = useGroupBoard(group.id);

  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState(false);

  async function leave() {
    if (leaving) return;
    setLeaving(true);
    setLeaveError(false);
    try {
      await leaveGroup(group.id);
      onLeave();
    } catch {
      setLeaveError(true);
    } finally {
      setLeaving(false);
    }
  }

  return (
    <View style={[styles.detail, compact && styles.compactDetail]}>
      <View style={[styles.groupHeading, { borderColor: colors.border }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{group.name}</Text>
        <DoomSpot name="/leaderboard" pose="invite" width={smallMascot ? 88 : 118} />
      </View>
      <GroupInvite group={group} />
      <View style={styles.board}>
        <View style={styles.boardHeader}>
          <View style={styles.boardCopy}>
            <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Today’s rankings</Text>
            <GroupMessage>{dateFormat.format(new Date(`${date}T00:00:00Z`))}</GroupMessage>
          </View>
          <GroupButton title="Refresh rankings" disabled={loading} onPress={() => void refresh()} />
        </View>
        {loading && <GroupMessage announce>{scores ? 'Refreshing rankings…' : 'Loading rankings…'}</GroupMessage>}
        {(error || syncFailed) && (
          <View style={[styles.notice, { backgroundColor: colors.accentSurface }]}>
            <GroupMessage announce>{error || 'Your count could not sync. Refresh to try again.'}</GroupMessage>
          </View>
        )}
        {scores && scores.length > 0 && <GroupRanking scores={scores} />}
        {scores?.length === 0 && <GroupMessage>No members to display.</GroupMessage>}
      </View>
      {confirmLeave ? (
        <View style={[styles.notice, styles.board, { backgroundColor: colors.accentSurface }]}>
          <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>Leave this group?</Text>
          <GroupMessage>Leaving removes your shared totals from this group.</GroupMessage>
          {leaveError && <GroupMessage announce>Could not leave the group. Check your connection and retry.</GroupMessage>}
          <View style={styles.leaveActions}>
            <GroupButton title="Confirm leave" onPress={() => void leave()} disabled={leaving} />
            <GroupButton title="Stay in group" primary
              onPress={() => run(() => setConfirmLeave(false), { to: '/leaderboard', reverse: true })}
              disabled={leaving} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <GroupButton title="Leave group"
            onPress={() => run(() => setConfirmLeave(true), { to: '/leaderboard' })} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  detail: { gap: 16 },
  compactDetail: { gap: 12 },
  groupHeading: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  title: { flex: 1, flexShrink: 1, fontSize: 27, fontWeight: '700' },
  heading: { fontSize: 20, fontWeight: '700' },
  board: { gap: 8 },
  boardHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  boardCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 124, gap: 2 },
  notice: { padding: 12, borderRadius: radius.field },
  actions: { alignItems: 'flex-start' },
  leaveActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
