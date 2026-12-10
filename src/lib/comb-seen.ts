/**
 * How many sessions today's comb cell held when this browser last showed it,
 * so a cell that has filled since can play its honey once. Kept in
 * localStorage per user, like the milestone record (milestone-seen.ts), and
 * cleared with it on sign-out.
 */

// Named before the rename to BeePrep; kept so stored state still applies.
export const TODAY_PREFIX = "beprep-today:";
const storageKey = (userId: string) => `${TODAY_PREFIX}${userId}`;

export interface TodayRecord {
  /** Local date, YYYY-MM-DD (dayKey in dates.ts). */
  day: string;
  count: number;
}

/**
 * What today's cell should play: "first" when honey should rise into a cell
 * that was empty, "more" for a pulse when another session was added, or null.
 * With no record yet (a first visit, or a new browser) nothing plays.
 */
export function todayFresh(stored: TodayRecord | null, today: string, count: number): "first" | "more" | null {
  if (!stored || count <= 0) return null;
  const before = stored.day === today ? stored.count : 0;
  if (count <= before) return null;
  return before === 0 ? "first" : "more";
}

/** The stored record, or null when there's none, it's unreadable or storage is off. */
export function readToday(userId: string): TodayRecord | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== "object" || value === null) return null;
    const { day, count } = value as Record<string, unknown>;
    return typeof day === "string" && typeof count === "number" ? { day, count } : null;
  } catch {
    return null;
  }
}

/** Never throws: with storage off, the cell just plays again next time. */
export function writeToday(userId: string, record: TodayRecord): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(record));
  } catch {
    // Private mode or full storage.
  }
}
