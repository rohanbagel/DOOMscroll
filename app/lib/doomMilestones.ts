export type DoomComment = { id: string; milestone: number; remark: string };

const earlyMilestones = [0, 1, 5, 10, 15, 25, 40, 50, 69, 75, 100];

export function doomMilestone(count: number): number {
  if (count <= 100) return earlyMilestones.findLast((milestone) => milestone <= count) ?? 0;
  const step = count < 500 ? 25 : count < 2000 ? 50 : 100;
  return Math.floor(count / step) * step;
}

export function selectDoomComment(
  comments: DoomComment[],
  milestone: number,
  recent: string[],
  random = Math.random,
): DoomComment | undefined {
  const pool = comments.filter((comment) => comment.milestone === Math.min(2100, milestone));
  const unseen = pool.filter((comment) => !recent.includes(comment.id));
  if (unseen.length) return unseen[Math.floor(random() * unseen.length)];
  return pool.reduce<DoomComment | undefined>((oldest, comment) =>
    !oldest || recent.indexOf(comment.id) < recent.indexOf(oldest.id) ? comment : oldest, undefined);
}
