import type { Session } from '@supabase/supabase-js';

import { supabase } from '../supabase';

const domain = '@accounts.doomscroll.invalid';

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function validUsername(value: string) {
  return /^[a-z0-9_]{3,24}$/.test(normalizeUsername(value));
}

export function accountUsername(session: Session | null) {
  const email = session?.user.email;
  return email?.endsWith(domain) && !session?.user.is_anonymous
    ? email.slice(0, -domain.length)
    : null;
}

async function checkSignupConfiguration() {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error('Private Groups are unavailable in this build.');

  const response = await fetch(`${url.replace(/\/+$/, '')}/auth/v1/settings`, {
    headers: { apikey: key },
  }).catch(() => null);
  if (!response?.ok) throw new Error('Could not reach Groups. Check your connection and try again.');
  const settings = await response.json();
  // Unconfirmed internal addresses cannot receive a confirmation link.
  if (settings.mailer_autoconfirm !== true || settings.disable_signup) {
    throw new Error('Username accounts are awaiting server configuration.');
  }
}

export async function authenticateGroupAccount(
  mode: 'signin' | 'signup',
  username: string,
  password: string,
) {
  if (!supabase) throw new Error('Private Groups are unavailable in this build.');
  if (!validUsername(username)) throw new Error('Use 3–24 letters, numbers, or underscores.');
  if (mode === 'signup' && password.length < 8) throw new Error('Use at least 8 characters for your password.');

  const email = normalizeUsername(username) + domain;
  if (mode === 'signin') {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session) throw new Error('Could not sign in. Check your username and password and try again.');
    return data.session;
  }

  await checkSignupConfiguration();
  const { data: current, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error('Could not load your account. Try again.');

  if (current.session?.user.is_anonymous) {
    // Convert in place so existing memberships retain their original user ID.
    const { data, error } = await supabase.auth.updateUser({ email, password });
    if (error) throw new Error('Could not create the account. Try another username or check your connection.');
    if (data.user.email !== email || data.user.is_anonymous) {
      throw new Error('Username accounts are awaiting server configuration.');
    }
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error || !accountUsername(refreshed.data.session)) {
      throw new Error('Account saved. Sign in using your new username and password.');
    }
    return refreshed.data.session;
  }

  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw new Error('Could not create the account. Try another username or check your connection.');
  if (!data.session) throw new Error('Username accounts are awaiting server configuration.');
  return data.session;
}
