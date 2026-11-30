import AsyncStorage from '@react-native-async-storage/async-storage';

import starterCatalog from '../assets/doom-commentary.json';
import { selectDoomComment, type DoomComment } from './doomMilestones';
import { supabase } from './supabase';

const catalogKey = 'doom-comment-catalog-v1';
const historyKey = 'doom-comment-history-v1';
const preferenceKey = 'doom-comment-enabled-v1';
type History = { date: string; milestone: number; recent: string[] };

let catalog: Promise<DoomComment[]> | undefined;
let queue: Promise<unknown> = Promise.resolve();

export async function commentaryEnabled() {
  return (await AsyncStorage.getItem(preferenceKey)) !== 'off';
}

export async function setCommentaryEnabled(enabled: boolean) {
  await AsyncStorage.setItem(preferenceKey, enabled ? 'on' : 'off');
}

async function refreshCatalog() {
  if (!supabase) return;
  const rows: DoomComment[] = [];
  const pageSize = 200;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('doom_comments')
      .select('id,milestone,remark').order('id').range(offset, offset + pageSize - 1);
    if (error || !data) return;
    rows.push(...data);
    if (data.length < pageSize) break;
  }
  await AsyncStorage.setItem(catalogKey, JSON.stringify(rows));
  catalog = Promise.resolve(rows);
}

function readCatalog() {
  if (!catalog) {
    catalog = AsyncStorage.getItem(catalogKey).then((value) => {
      const cached: unknown = value ? JSON.parse(value) : null;
      return Array.isArray(cached) ? cached as DoomComment[] : starterCatalog;
    }).catch(() => starterCatalog);
    void refreshCatalog().catch(() => undefined);
  }
  return catalog;
}

export function claimDoomComment(date: string, milestone: number, isVisible: () => boolean) {
  const result = queue.then(async () => {
    if (!await commentaryEnabled()) return;
    const [raw, comments] = await Promise.all([AsyncStorage.getItem(historyKey), readCatalog()]);
    let history: History | undefined;
    try { history = raw ? JSON.parse(raw) as History : undefined; } catch { /* Discard unreadable history. */ }
    if (!isVisible() || (history?.date === date && milestone <= history.milestone)) return;

    const recent = Array.isArray(history?.recent) ? history.recent : [];
    const comment = selectDoomComment(comments, milestone, recent);
    if (!comment) return;
    const next = { date, milestone, recent: [...recent.filter((id) => id !== comment.id), comment.id].slice(-1000) };
    await AsyncStorage.setItem(historyKey, JSON.stringify(next));
    if (isVisible()) return comment;
  });
  queue = result.catch(() => undefined);
  return result;
}
