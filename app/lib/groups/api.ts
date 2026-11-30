import { supabase } from '../supabase';
import { accountUsername } from './account';
import { normalizeInviteCode, type GroupMemberScore, type ReelGroup } from './model';

function groupsClient() {
  if (!supabase) throw new Error('Groups are not configured for this build.');
  return supabase;
}

export async function getGroupSession() {
  const { data, error } = await groupsClient().auth.getSession();
  if (error) throw error;
  return data.session;
}

async function ensureGroupSession() {
  const username = accountUsername(await getGroupSession());
  if (!username) throw new Error('Sign in with a Groups account to continue.');
  return username;
}

export async function createGroup(name: string): Promise<string> {
  const username = await ensureGroupSession();
  const { data, error } = await groupsClient().rpc('create_reel_group', {
    p_name: name.trim(),
    p_display_name: username,
  });
  if (error) throw error;
  return data;
}

export async function joinGroup(code: string): Promise<string> {
  const username = await ensureGroupSession();
  const { data, error } = await groupsClient().rpc('join_reel_group', {
    p_code: normalizeInviteCode(code),
    p_display_name: username,
  });
  if (error?.code === 'P0001') throw new Error('Too many attempts. Try again in a minute.');
  if (error) throw error;
  if (!data) throw new Error('That invite code does not match a group.');
  return data;
}

export async function listGroups(): Promise<ReelGroup[]> {
  if (!(await getGroupSession())) return [];
  const { data, error } = await groupsClient().rpc('list_reel_groups');
  if (error) throw error;
  return data ?? [];
}

export async function readBoard(groupId: string, date: string): Promise<GroupMemberScore[]> {
  const { data, error } = await groupsClient().rpc('read_reel_group_board', {
    p_group_id: groupId,
    p_date: date,
  });
  if (error) throw error;
  return data ?? [];
}

export async function leaveGroup(groupId: string) {
  const { error } = await groupsClient().rpc('leave_reel_group', { p_group_id: groupId });
  if (error) throw error;
}

export async function writeDailyTotal(date: string, count: number) {
  const { error } = await groupsClient().rpc('sync_reel_group_total', {
    p_date: date,
    p_reel_count: count,
  });
  if (error) throw error;
}
