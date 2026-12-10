import { solvedByDifficulty, type Attempt } from "@/lib/mastery";
import { newlyReached } from "@/lib/milestone-seen";
import { activityFromSessions, longestStreak, milestones, type Milestone } from "@/lib/stats";

interface Scored {
  id: string;
  total: number;
  completed_at: string;
}

/** The counts milestones() reads, from completed sessions and question attempts. The dashboard and the report share it. */
export function milestoneInput(sessions: { total: number; completed_at: string }[], attempts: Attempt[]) {
  const solved = solvedByDifficulty(attempts);
  return {
    sessions: sessions.length,
    solved: solved.easy + solved.medium + solved.hard,
    streak: longestStreak(activityFromSessions(sessions)),
    best: sessions.reduce((max, s) => Math.max(max, s.total), 0),
  };
}

export interface Celebration {
  /** Set when this session beat every earlier one (not on the very first session). */
  personalBest: { previous: number } | null;
  /**
   * Reached milestones this browser hasn't shown yet. With no record (`seen`
   * null) none, unless this is the first session ever: then everything reached
   * is new (at least "first flight").
   */
  milestones: Milestone[];
}

/**
 * What a report just finished should celebrate. It only reads the milestone
 * record: the profile still fills a new badge with honey the next time it's seen.
 */
export function reportCelebration({
  sessionId,
  sessions,
  attempts,
  seen,
}: {
  sessionId: string;
  sessions: Scored[];
  attempts: Attempt[];
  seen: string[] | null;
}): Celebration {
  const current = sessions.find((s) => s.id === sessionId);
  if (!current) return { personalBest: null, milestones: [] };

  const earlier = sessions.filter((s) => s.id !== sessionId);
  const previous = earlier.reduce((max, s) => Math.max(max, s.total), -Infinity);
  const personalBest = earlier.length > 0 && current.total > previous ? { previous } : null;

  const reached = milestones(milestoneInput(sessions, attempts)).items.filter((m) => m.done);
  const known = seen ?? (sessions.length === 1 ? [] : null);
  const fresh = new Set(newlyReached(reached.map((m) => m.key), known));
  return { personalBest, milestones: reached.filter((m) => fresh.has(m.key)) };
}

// Named before the rename to BeePrep; kept so stored state still applies.
const FRESH_KEY = "beprep-fresh-report";

/** Marks a session's report as just finished, so it celebrates once when it opens. This tab only (sessionStorage). Never throws. */
export function markFreshReport(sessionId: string) {
  try {
    sessionStorage.setItem(FRESH_KEY, sessionId);
  } catch {
    // Storage off: the report just won't celebrate.
  }
}

/** Whether this report was just finished in this tab. Read during render: it doesn't use the mark up (clearFreshReport does). */
export function isFreshReport(sessionId: string): boolean {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(FRESH_KEY) === sessionId;
  } catch {
    return false;
  }
}

/** Uses up the mark, so reopening the report never celebrates again. */
export function clearFreshReport(sessionId: string) {
  try {
    if (sessionStorage.getItem(FRESH_KEY) === sessionId) sessionStorage.removeItem(FRESH_KEY);
  } catch {
    // Nothing kept.
  }
}
