import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { DoomSpot, useDoomBack, useDoomMotion } from '@/components/DoomMotion';
import { GroupAccountForm } from '@/components/groups/GroupAccountForm';
import { GroupButton, GroupMessage } from '@/components/groups/GroupControls';
import { GroupDetail } from '@/components/groups/GroupDetail';
import { GroupForm, type GroupFormMode } from '@/components/groups/GroupForm';
import { GroupPicker } from '@/components/groups/GroupPicker';
import { useColorScheme } from '@/components/useColorScheme';
import { useCompactViewport } from '@/components/useCompactViewport';
import Colors from '@/constants/Colors';
import { compactScreen, radius } from '@/constants/Layout';
import { createGroup, joinGroup } from '@/lib/groups/api';
import { accountUsername } from '@/lib/groups/account';
import { groupError } from '@/lib/groups/errors';
import { useGroups } from '@/lib/groups/useGroups';
import { supabase } from '@/lib/supabase';

export default function GroupsScreen() {
  const colors = Colors[useColorScheme()];
  const compact = useCompactViewport();
  const [session, setSession] = useState<Session | null>();
  const [intent, setIntent] = useState<GroupFormMode | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let subscribed = true;
    let authEventReceived = false;
    const { data: { subscription } } = client.auth.onAuthStateChange((event, next) => {
      if (!subscribed || event === 'INITIAL_SESSION') return;
      authEventReceived = true;
      setAuthError(false);
      setSession(next);
    });
    void client.auth.getSession().then(({ data, error }) => {
      if (!subscribed || authEventReceived) return;
      setAuthError(Boolean(error));
      setSession(data.session);
    });
    return () => {
      subscribed = false;
      subscription.unsubscribe();
    };
  }, []);

  const username = accountUsername(session ?? null);
  if (username && session && !showAccount) {
    return <SignedInGroups key={session.user.id} username={username} initialForm={intent}
      onIntentHandled={() => setIntent(null)} />;
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={[styles.content, compact && compactScreen]}
      bounces={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {!supabase ? (
        <GroupMessage>Private Groups are unavailable in this build. Personal tracking is available on Today.</GroupMessage>
      ) : session === undefined ? (
        <GroupMessage announce>Loading Groups account…</GroupMessage>
      ) : showAccount ? (
        <GroupAccountForm upgrading={session?.user.is_anonymous === true}
          onComplete={() => setShowAccount(false)}
          onCancel={() => { setIntent(null); setShowAccount(false); }} />
      ) : (
        <>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>Scroll less together</Text>
          <GroupMessage>Use a username and password to create or join a private group.</GroupMessage>
          {authError && <GroupMessage announce>Could not restore your session. Sign in to try again.</GroupMessage>}
          <View style={styles.actions}>
            <GroupButton title="Create group" primary onPress={() => { setIntent('create'); setShowAccount(true); }} />
            <GroupButton title="Join with code" onPress={() => { setIntent('join'); setShowAccount(true); }} />
          </View>
          <View style={styles.secondaryAction}>
            <GroupButton title="Sign in or create an account" quiet onPress={() => setShowAccount(true)} />
          </View>
          <DoomSpot name="/leaderboard" width={compact ? 100 : undefined} style={styles.doom} />
        </>
      )}
    </ScrollView>
  );
}

function SignedInGroups({ username, initialForm, onIntentHandled }: {
  username: string;
  initialForm: GroupFormMode | null;
  onIntentHandled: () => void;
}) {
  const colors = Colors[useColorScheme()];
  const compact = useCompactViewport();
  const { run } = useDoomMotion();
  const { groups, selected, selectGroup, forgetGroup, loading, error, refresh } = useGroups(!!supabase);
  const [form, setForm] = useState<GroupFormMode | null>(initialForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [signOutError, setSignOutError] = useState(false);

  useEffect(() => {
    if (initialForm) onIntentHandled();
  }, [initialForm, onIntentHandled]);

  function openForm(mode: GroupFormMode | null) {
    run(() => {
      setFormError(null);
      setForm(mode);
    }, { to: '/leaderboard', reverse: mode === null });
  }

  useDoomBack(form && !busy ? () => openForm(null) : null);

  async function submit(value: string) {
    if (!form || busy) return;
    setBusy(true);
    setFormError(null);
    try {
      const id = form === 'create' ? await createGroup(value) : await joinGroup(value);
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
      contentContainerStyle={[styles.content, compact && compactScreen]}
      bounces={false}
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
          {!form && (
            <View style={styles.actions}>
              <GroupButton title="Create group" primary={!selected} onPress={() => openForm('create')} />
              <GroupButton title="Join with code" onPress={() => openForm('join')} />
            </View>
          )}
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
          {form && (
            <GroupForm key={form} mode={form} onSubmit={(value) => void submit(value)}
              onCancel={() => openForm(null)} busy={busy} error={formError} />
          )}
          {(!selected || form) && <DoomSpot name="/leaderboard" width={compact ? 100 : undefined} style={styles.doom} />}
          {!form && (
            <View>
              <View style={styles.account}>
                <GroupMessage>Signed in as @{username}</GroupMessage>
                <GroupButton title="Sign out" quiet onPress={() => {
                  setSignOutError(false);
                  void supabase?.auth.signOut({ scope: 'local' }).then(({ error: failure }) => {
                    setSignOutError(Boolean(failure));
                  });
                }} />
              </View>
              {signOutError && <GroupMessage announce>Could not sign out. Try again.</GroupMessage>}
            </View>
          )}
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
  secondaryAction: { alignSelf: 'flex-start' },
  account: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
});
