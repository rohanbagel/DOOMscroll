import { StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius } from '@/constants/Layout';
import { type GroupMemberScore, rankScores } from '@/lib/groups/model';

export function GroupRanking({ scores }: { scores: GroupMemberScore[] }) {
  const colors = Colors[useColorScheme()];
  return (
    <View style={[styles.list, { borderColor: colors.border }]}>
      {rankScores(scores).map(({ member_id, display_name, reel_count, rank }) => (
        <View key={member_id} accessible
          accessibilityLabel={[rank === null ? null : `Rank ${rank}`, display_name,
            reel_count === null ? 'Waiting for sync' : `${reel_count} ${reel_count === 1 ? 'Reel' : 'Reels'}`,
          ].filter(Boolean).join(', ')}
          style={[styles.row, { borderColor: colors.border }]}>
          {rank !== null && (
            <Text style={[styles.rank, { color: colors.accent, backgroundColor: colors.accentSurface }]}>{rank}</Text>
          )}
          <Text style={[styles.name, { color: colors.text }]}>{display_name}</Text>
          <Text style={[styles.total, { color: colors.secondaryText }]}>
            {reel_count === null ? 'Waiting for sync' : `${reel_count} ${reel_count === 1 ? 'reel' : 'reels'}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: StyleSheet.hairlineWidth },
  row: { paddingVertical: 12, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth },
  rank: { minWidth: 32, textAlign: 'center', padding: 4, borderRadius: radius.field, fontVariant: ['tabular-nums'], fontSize: 15, fontWeight: '700' },
  name: { flex: 1, minWidth: 85, fontSize: 16, fontWeight: '600' },
  total: { fontVariant: ['tabular-nums'], fontSize: 14, flexShrink: 1 },
});
