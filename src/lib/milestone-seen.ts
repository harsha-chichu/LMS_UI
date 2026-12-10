/**
 * Which milestones this browser has already shown someone, so a newly reached
 * one can be celebrated once. Kept in localStorage per user; keys are only ever
 * added. With nothing stored yet (a first visit, or a new browser) we record
 * what's reached silently instead of celebrating all of it at once.
 *
 * Keys are `<ladder>-<step>` (see milestones() in stats.ts). A step counts as
 * seen when that step or a higher one on its ladder was seen, so a count that
 * drops back (an admin reset, a capped history) never re-celebrates a rung.
 */

import { TODAY_PREFIX } from "@/lib/comb-seen";

// Named before the rename to BeePrep; kept so milestones people already saw stay seen.
const PREFIX = "beprep-milestones:";
const storageKey = (userId: string) => `${PREFIX}${userId}`;

function parse(key: string): { ladder: string; step: number } | null {
  const at = key.lastIndexOf("-");
  const step = Number(key.slice(at + 1));
  return at > 0 && Number.isFinite(step) ? { ladder: key.slice(0, at), step } : null;
}

/** Reached keys above anything seen on their ladder. With no record yet (`seen` null), none. */
export function newlyReached(reached: string[], seen: string[] | null): string[] {
  if (seen === null) return [];
  const top = new Map<string, number>();
  for (const key of seen) {
    const p = parse(key);
    if (p) top.set(p.ladder, Math.max(p.step, top.get(p.ladder) ?? -Infinity));
  }
  return reached.filter((key) => {
    const p = parse(key);
    return p ? p.step > (top.get(p.ladder) ?? -Infinity) : !seen.includes(key);
  });
}

/**
 * What to celebrate and what to store, given the reached keys and the stored
 * record. `write` is null when nothing needs storing.
 */
export function settle(reached: string[], seen: string[] | null): { fresh: string[]; write: string[] | null } {
  const fresh = newlyReached(reached, seen);
  const write = seen === null || fresh.length > 0 ? [...new Set([...(seen ?? []), ...reached])] : null;
  return { fresh, write };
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

/** Store `keys` (settle() gives the union with what was seen). Never throws. */
export function writeSeen(userId: string, keys: string[]): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(keys));
  } catch {
    // Private mode or full storage: the celebration just won't be remembered.
  }
}

/**
 * Forget every account's records on this browser, milestones and today's comb
 * cell (on sign-out, so a shared device keeps no trace). Never throws.
 */
export function clearSeen(): void {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) if (key?.startsWith(PREFIX) || key?.startsWith(TODAY_PREFIX)) localStorage.removeItem(key);
  } catch {
    // Storage off: nothing was kept.
  }
}
