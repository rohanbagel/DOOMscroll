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
