export type ReelGroup = {
  id: string;
  name: string;
  invite_code: string;
};

export type GroupMemberScore = {
  member_id: string;
  display_name: string;
  reel_count: number | null;
};

export const GROUP_NAME_LIMIT = 48;
export const DISPLAY_NAME_LIMIT = 32;
export const INVITE_CODE_LENGTH = 16;

export function isValidName(name: string, limit: number) {
  const length = [...name.trim()].length;
  return length > 0 && length <= limit;
}

export function normalizeInviteCode(code: string) {
  return code.trim().toLowerCase();
}

export function isValidInviteCode(code: string) {
  return /^[0-9a-f]{16}$/.test(normalizeInviteCode(code));
}

export function localCalendarDate(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

export function rankScores(scores: GroupMemberScore[]) {
  const orderedScores = [...scores].sort((a, b) => {
    if (a.reel_count === null) return b.reel_count === null ? 0 : 1;
    if (b.reel_count === null) return -1;
    return a.reel_count - b.reel_count;
  });

  let previousCount: number | null = null;
  let rank = 0;
  return orderedScores.map((score, index) => {
    if (score.reel_count !== previousCount) rank = index + 1;
    previousCount = score.reel_count;
    return { ...score, rank: score.reel_count === null ? null : rank };
  });
}
