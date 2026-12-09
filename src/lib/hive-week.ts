import { HONEY_SCORE } from "@/lib/constants";
import { addDays, startOfDay } from "@/lib/dates";

/**
 * The signed-in hive's honey (components/brand/YourHive.tsx): one full cell
 * per completed session, this week in the top corner and last week in the
 * bottom one, sealed with wax at HONEY_SCORE or more.
 */

/** A week shows at most this many sessions: one per honey slot in a corner. */
export const HIVE_SLOTS = 7;

export interface HiveSession {
  id: string;
  total: number;
  completed_at: string;
}

/** A session's cell: which session, and whether it's sealed with wax. */
export interface HiveCellSession {
  id: string;
  sealed: boolean;
}

/** Local midnight on the Sunday that starts `now`'s week, as the activity heatmap's columns do. */
export function weekStart(now: Date) {
  const today = startOfDay(now);
  return addDays(today, -today.getDay());
}

/**
 * This week's and last week's sessions, oldest first. A busy week shows its
 * newest HIVE_SLOTS, so a session just finished always has a cell.
 */
export function hiveWeeks(sessions: HiveSession[], now: Date) {
  const thisStart = weekStart(now).getTime();
  const lastStart = addDays(weekStart(now), -7).getTime();
  const oldestFirst = [...sessions].sort((a, b) => Date.parse(a.completed_at) - Date.parse(b.completed_at));
  const between = (from: number, to: number): HiveCellSession[] =>
    oldestFirst
      .filter((s) => {
        const t = Date.parse(s.completed_at);
        return t >= from && t < to;
      })
      .slice(-HIVE_SLOTS)
      .map((s) => ({ id: s.id, sealed: s.total >= HONEY_SCORE }));
  return { thisWeek: between(thisStart, Infinity), lastWeek: between(lastStart, thisStart) };
}

/** The slot the next session will fill, which this week's bee tends; the last one once the week is full. */
export function nextSlot(filled: number) {
  return Math.min(filled, HIVE_SLOTS - 1);
}

/** The newest filled slot, which last week's bee tends; the first when the week was empty. */
export function newestSlot(filled: number) {
  return Math.max(Math.min(filled, HIVE_SLOTS) - 1, 0);
}
