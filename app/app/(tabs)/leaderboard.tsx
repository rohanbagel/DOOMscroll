import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { DoomSpot, useDoomBack, useDoomMotion } from '@/components/DoomMotion';
import { GroupButton, GroupMessage } from '@/components/groups/GroupControls';
import { GroupDetail } from '@/components/groups/GroupDetail';
import { GroupForm, type GroupFormMode } from '@/components/groups/GroupForm';
import { GroupPicker } from '@/components/groups/GroupPicker';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius } from '@/constants/Layout';
import { createGroup, joinGroup } from '@/lib/groups/api';
import { groupError } from '@/lib/groups/errors';
import { useGroups } from '@/lib/groups/useGroups';
import { supabase } from '@/lib/supabase';

export default function GroupsScreen() {
  const colors = Colors[useColorScheme()];
  const { run } = useDoomMotion();
  const { groups, selected, selectGroup, forgetGroup, loading, error, refresh } = useGroups(!!supabase);
  const [form, setForm] = useState<GroupFormMode | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function openForm(mode: GroupFormMode | null) {
    run(() => {
      setFormError(null);
      setForm(mode);
    }, { to: '/leaderboard', reverse: mode === null });
  }

  useDoomBack(form && !busy ? () => openForm(null) : null);

  async function submit(value: string, displayName: string) {
    if (!form || busy) return;
    setBusy(true);
    setFormError(null);
    try {
      const id = form === 'create' ? await createGroup(value, displayName) : await joinGroup(value, displayName);
      setForm(null);
      await refresh(id);
    } catch (failure) {
      setFormError(groupError(failure, 'Could not ' + form + ' the group. Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag">
      {!supabase ? (
        <View style={[styles.empty, { backgroundColor: colors.accentSurface, borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Groups unavailable</Text>
          <GroupMessage>Private groups are unavailable in this build. You can still see your own counts on Today.</GroupMessage>
          <DoomSpot name="/leaderboard" style={styles.doom} />
        </View>
      ) : (
        <>
          {!selected && !form && !loading && !error && (
            <View style={[styles.empty, { backgroundColor: colors.accentSurface, borderColor: colors.border }]}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Scroll less together</Text>
              <GroupMessage>Create a private group or use an invite code to compare daily Reel counts with friends.</GroupMessage>
            </View>
          )}
          {Platform.OS !== 'android' && <GroupMessage>Reel totals sync from Android devices.</GroupMessage>}
          <GroupPicker groups={groups} selectedId={selected?.id} disabled={busy}
            onSelect={(id) => {
              if (id === selected?.id && !form) return;
              run(() => {
                setForm(null);
                setFormError(null);
                selectGroup(id);
              }, { to: '/leaderboard' });
            }} />
          {!form && selected && (
            <Animated.View key={selected.id} entering={FadeIn.duration(180)}>
              <GroupDetail group={selected} onLeave={() => {
                forgetGroup(selected.id);
                void refresh();
              }} />
            </Animated.View>
          )}
          {error && (
            <View style={[styles.status, { backgroundColor: colors.accentSurface }]}>
              <GroupMessage announce>{error}</GroupMessage>
              <GroupButton title="Retry loading groups" disabled={loading || busy} onPress={() => void refresh()} />
            </View>
          )}
          {loading && !selected && <GroupMessage announce>Loading groups…</GroupMessage>}
          {form ? (
            <GroupForm key={form} mode={form} onSubmit={(value, name) => void submit(value, name)}
              onCancel={() => openForm(null)} busy={busy} error={formError} />
          ) : (
            <View style={styles.actions}>
              <GroupButton title="Create group" primary={!selected} onPress={() => openForm('create')} />
              <GroupButton title="Join with code" onPress={() => openForm('join')} />
            </View>
          )}
          {(!selected || form) && <DoomSpot name="/leaderboard" style={styles.doom} />}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 18,
  },
  empty: { padding: 20, borderRadius: radius.panel, borderWidth: StyleSheet.hairlineWidth, gap: 8 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  doom: { alignSelf: 'flex-end' },
  status: { alignItems: 'flex-start', padding: 16, gap: 8, borderRadius: radius.panel },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
