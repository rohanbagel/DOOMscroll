import { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, touchTarget } from '@/constants/Layout';
import { authenticateGroupAccount, validUsername } from '@/lib/groups/account';

import { GroupButton, GroupMessage } from './GroupControls';

export function GroupAccountForm({ upgrading, onComplete, onCancel }: {
  upgrading: boolean;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const colors = Colors[useColorScheme()];
  const [mode, setMode] = useState<'signin' | 'signup'>(upgrading ? 'signup' : 'signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const creating = mode === 'signup';
  const valid = validUsername(username) && password.length >= (creating ? 8 : 1);
  const field = [styles.field, { color: colors.text, borderColor: colors.border, backgroundColor: colors.background }];

  async function submit() {
    if (!valid || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await authenticateGroupAccount(mode, username, password);
      onComplete();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not continue. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={[styles.panel, { backgroundColor: colors.accentSurface, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
        {creating ? 'Create your Groups account' : 'Sign in to Private Groups'}
      </Text>
      {upgrading && creating && <GroupMessage>Add a username and password to keep your existing groups.</GroupMessage>}
      <Text style={{ color: colors.text }}>Username</Text>
      <TextInput accessibilityLabel="Username" style={field} autoCapitalize="none" autoCorrect={false}
        autoComplete="username" editable={!busy} value={username} onChangeText={setUsername} />
      <Text style={{ color: colors.text }}>Password</Text>
      <TextInput accessibilityLabel="Password" style={field} secureTextEntry autoCapitalize="none" autoCorrect={false}
        autoComplete={creating ? 'new-password' : 'current-password'} editable={!busy}
        value={password} onChangeText={setPassword} onSubmitEditing={() => void submit()} />
      {creating && <GroupMessage>Use 3–24 letters, numbers or underscores for your username and at least 8 characters for your password. Save your password somewhere safe. Password reset is currently unavailable.</GroupMessage>}
      {error && <GroupMessage announce>{error}</GroupMessage>}
      <GroupButton title={busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'} primary
        disabled={!valid || busy} onPress={() => void submit()} />
      <GroupButton title={creating ? 'I already have an account' : 'Create an account'} disabled={busy} onPress={() => {
        setError(null);
        setPassword('');
        setMode(creating ? 'signin' : 'signup');
      }} />
      <GroupButton title="Cancel" disabled={busy} onPress={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { padding: 16, gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.panel },
  title: { fontSize: 21, fontWeight: '700' },
  field: { minHeight: touchTarget, padding: 12, borderWidth: 1, borderRadius: radius.field, fontSize: 16 },
});
