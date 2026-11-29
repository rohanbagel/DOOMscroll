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
