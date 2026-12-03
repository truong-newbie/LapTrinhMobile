import { dbQueryAll } from '@/db/sqlite';

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso.slice(0, 10);
  }
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export async function computeUserStreaks(
  userId: string,
): Promise<{ currentStreak: number; longestStreak: number }> {
  const rows = await dbQueryAll<{ reviewed_at: string }>(
    'SELECT reviewed_at FROM review_history WHERE user_id = ? ORDER BY reviewed_at DESC',
    [userId],
  );

  const uniqueDates = Array.from(
    new Set(rows.map(r => toLocalDateKey(String(r.reviewed_at)))),
  ).sort();

  if (uniqueDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  let longestStreak = 0;
  let running = 0;
  let prev: string | null = null;
  for (const dateKey of uniqueDates) {
    if (prev && shiftDateKey(prev, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prev = dateKey;
  }

  const dateSet = new Set(uniqueDates);
  const today = toLocalDateKey(new Date().toISOString());
  let cursor = dateSet.has(today) ? today : shiftDateKey(today, -1);
  let currentStreak = 0;
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return { currentStreak, longestStreak };
}
