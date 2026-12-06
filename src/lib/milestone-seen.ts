/**
 * Which milestones this browser has already shown someone, so a newly reached
 * one can be celebrated once. Kept in localStorage per user; keys are only ever
 * added. With nothing stored yet (a first visit, or a new browser) we record
 * what's reached silently instead of celebrating all of it at once.
 */

const storageKey = (userId: string) => `beprep-milestones:${userId}`;

/** Reached keys not seen before. With no record yet (`seen` null), none. */
export function newlyReached(reached: string[], seen: string[] | null): string[] {
  if (seen === null) return [];
  const known = new Set(seen);
  return reached.filter((key) => !known.has(key));
}

/** The stored keys, or null when there are none, they're unreadable or storage is off. */
export function readSeen(userId: string): string[] | null {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) && value.every((v) => typeof v === "string") ? value : null;
  } catch {
    return null;
  }
}

/** Store `keys` (the caller passes the union with what was seen). Never throws. */
export function writeSeen(userId: string, keys: string[]): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(keys));
  } catch {
    // Private mode or full storage: the celebration just won't be remembered.
  }
}
