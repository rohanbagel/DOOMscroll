import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { radius, touchTarget } from '@/constants/Layout';
import { GROUP_NAME_LIMIT, INVITE_CODE_LENGTH, isValidInviteCode, isValidName } from '@/lib/groups/model';

import { GroupButton, GroupMessage } from './GroupControls';

export type GroupFormMode = 'create' | 'join';

export function GroupForm({ mode, onSubmit, onCancel, busy, error }: {
  mode: GroupFormMode;
  onSubmit: (value: string) => void;
  onCancel: () => void;
  busy: boolean;
  error: string | null;
}) {
  const colors = Colors[useColorScheme()];
  const [groupValue, setGroupValue] = useState('');
  const creating = mode === 'create';
  const label = creating ? 'Group name' : 'Invite code';
  const valid = creating ? isValidName(groupValue, GROUP_NAME_LIMIT) : isValidInviteCode(groupValue);
  const fieldStyle = [styles.field, { color: colors.text, borderColor: colors.border }];

  return (
    <View style={[styles.form, { borderColor: colors.border, backgroundColor: colors.accentSurface }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: colors.text }]}>
        {creating ? 'Create a private group' : 'Join a private group'}
      </Text>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={fieldStyle}
        value={groupValue}
        onChangeText={setGroupValue}
        autoCapitalize={creating ? 'sentences' : 'none'}
        autoCorrect={creating}
        returnKeyType="done"
        onSubmitEditing={() => { if (valid && !busy) onSubmit(groupValue); }}
        editable={!busy}
      />
      {groupValue.trim().length > 0 && (creating ? !isValidName(groupValue, GROUP_NAME_LIMIT) : !isValidInviteCode(groupValue)) && (
        <GroupMessage>{creating
          ? `Use 1–${GROUP_NAME_LIMIT} characters for the group name.`
          : `Enter the ${INVITE_CODE_LENGTH}-character invite code.`}</GroupMessage>
      )}
      <GroupMessage>
        Creating or joining shares your username and today’s total from Android with members of this group. You can leave at any time.
      </GroupMessage>
      {error && <GroupMessage announce>{error}</GroupMessage>}
      <View style={styles.actions}>
        <GroupButton title={creating ? 'Create group' : 'Join group'} primary disabled={!valid || busy}
          onPress={() => onSubmit(groupValue)} />
        <GroupButton title="Cancel" disabled={busy} onPress={onCancel} />
      </View>
      {busy && <GroupMessage announce>{creating ? 'Creating group…' : 'Joining group…'}</GroupMessage>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, padding: 16, borderWidth: 1, borderRadius: radius.panel },
  heading: { fontSize: 20, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600' },
  field: { minHeight: touchTarget, fontSize: 16, borderWidth: 1, borderRadius: radius.field, padding: 12 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
