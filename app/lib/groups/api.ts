import { supabase } from '../supabase';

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
  if (await getGroupSession()) return;
  const { error } = await groupsClient().auth.signInAnonymously();
  if (error) throw error;
}

export async function createGroup(name: string, displayName: string): Promise<string> {
  await ensureGroupSession();
  const { data, error } = await groupsClient().rpc('create_reel_group', {
    p_name: name.trim(),
    p_display_name: displayName.trim(),
  });
  if (error) throw error;
  return data;
}
