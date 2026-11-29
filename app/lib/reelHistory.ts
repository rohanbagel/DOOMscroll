import type { ReelDay } from '@/modules/reel-tracker';

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
});

const rangeFormat = new Intl.DateTimeFormat(undefined, {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});

const hourFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', timeZone: 'UTC' });

function fromDateKey(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function formatReelDate(date: string) {
  return dateFormat.format(fromDateKey(date));
}

export function formatWeekRange(start: string, end: string) {
  return `${rangeFormat.format(fromDateKey(start))} – ${rangeFormat.format(fromDateKey(end))}`;
}

export function formatReelHour(hour: number) {
  return hourFormat.format(new Date(Date.UTC(2000, 0, 1, hour)));
}

export function formatReelTotal(count: number) {
  return `${count.toLocaleString()} ${count === 1 ? 'Reel' : 'Reels'}`;
}

export function previousWeek(days: ReelDay[]) {
  const today = days[0];
  if (!today) return null;

  // Shift from today's ISO date using UTC so DST cannot change which calendar week we pick.
  const monday = fromDateKey(today.date);
  const daysSinceMonday = (monday.getUTCDay() + 6) % 7;
  monday.setUTCDate(monday.getUTCDate() - daysSinceMonday - 7);
  const daysByDate = new Map(days.map((day) => [day.date, day]));
  const week = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date(monday);
    date.setUTCDate(date.getUTCDate() + offset);
    return daysByDate.get(date.toISOString().slice(0, 10));
  });
  return week.every((day) => day !== undefined) ? week : null;
}
