/**
 * Why a user is weak, worked out from their attempts: the habits the evaluator
 * keeps pointing out, a skill profile per rubric criterion, delivery trends,
 * and what changed in one session. Pure, so it can be unit tested; the
 * thresholds are INSIGHTS in lib/constants.
 */
import { INSIGHTS, WEAKNESS_CATEGORIES } from "@/lib/constants";
import type { Attempt, TopicMastery } from "@/lib/mastery";
import type { DeliveryStats, Difficulty, Domain, Report, WeaknessCategory } from "@/types";

/** An attempt the scorer tagged for weaknesses (an empty list means it found none). */
type Analysed = Attempt & { weaknesses: NonNullable<Attempt["weaknesses"]> };

const isAnalysed = (a: Attempt): a is Analysed => !a.skipped && Array.isArray(a.weaknesses);
const newestFirst = (a: Attempt, b: Attempt) => b.created_at.localeCompare(a.created_at);
const has = (a: Analysed, c: WeaknessCategory) => a.weaknesses.some((w) => w.category === c);
const round1 = (n: number) => Math.round(n * 10) / 10;
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Analysed attempts, newest first. */
export function analysedAttempts(attempts: Attempt[]): Analysed[] {
  return attempts.filter(isAnalysed).sort(newestFirst);
}

/** Categories that can be a habit; "other" is too vague to act on. */
const HABIT_CATEGORIES = (Object.keys(WEAKNESS_CATEGORIES) as WeaknessCategory[]).filter((c) => c !== "other");

export type HabitStatus = "not moving" | "getting better" | "new" | "fixed";

export interface HabitEvidence {
  sessionId: string;
  /** Position in the session, for /report/{sessionId}#q{n}. Null on attempts from before it was stored. */
  questionIndex: number | null;
  questionText: string | null;
  /** What the evaluator said. */
  text: string;
  score: number | null;
  domain: Domain;
  difficulty: Difficulty;
}

export interface Habit {
  category: WeaknessCategory;
  headline: string;
  label: string;
  tip: string;
  /** Answers it showed up in, out of `of` (the habit window). */
  count: number;
  of: number;
  /** Answers it showed up in among the newest INSIGHTS.recentWindow. */
  recentCount: number;
  status: HabitStatus;
  /** The last few answers, newest first: did it show up in each? */
  recent: boolean[];
  /** The newest answers it showed up in, newest first. */
  evidence: HabitEvidence[];
  /** Topics it showed up on, most often first, to aim a practice session at. */
  topics: string[];
  /** Where it showed up most, for that practice session. */
  domain: Domain;
  difficulty: Difficulty;
}

const RECENT_STRIP = 7;
const MAX_EVIDENCE = 2;
const MAX_TOPICS = 3;

function mostCommon<T>(items: T[]): T[] {
  const counts = new Map<T, number>();
  for (const x of items) counts.set(x, (counts.get(x) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([x]) => x);
}

function describe(category: WeaknessCategory, seenIn: Analysed[], window: Analysed[], status: HabitStatus): Habit {
  return {
    category,
    ...WEAKNESS_CATEGORIES[category],
    count: seenIn.filter((a) => window.includes(a)).length,
    of: window.length,
    recentCount: seenIn.filter((a) => window.slice(0, INSIGHTS.recentWindow).includes(a)).length,
    status,
    recent: window.slice(0, RECENT_STRIP).map((a) => has(a, category)),
    evidence: seenIn.slice(0, MAX_EVIDENCE).map((a) => ({
      sessionId: a.session_id,
      questionIndex: a.question_index ?? null,
      questionText: a.question_text ?? null,
      text: a.weaknesses.find((w) => w.category === category)!.text,
      score: a.score,
      domain: a.domain,
      difficulty: a.difficulty,
    })),
    topics: mostCommon(seenIn.flatMap((a) => a.topics)).slice(0, MAX_TOPICS),
    domain: mostCommon(seenIn.map((a) => a.domain))[0],
    difficulty: mostCommon(seenIn.map((a) => a.difficulty))[0],
  };
}

const STATUS_ORDER: Record<HabitStatus, number> = { "not moving": 0, new: 1, "getting better": 2, fixed: 3 };

/**
 * The weaknesses that keep coming back, across topics and domains.
 * - a habit: in INSIGHTS.habitMin or more of the last INSIGHTS.habitWindow analysed answers;
 * - new: only in the newest INSIGHTS.recentWindow of those, with older answers to compare against;
 * - getting better: its rate in the newest answers is well below its rate in the older ones;
 * - fixed: it was a habit before the user's last INSIGHTS.fixedAfterSessions sessions and
 *   hasn't shown up in them since.
 * Active habits come first (not moving, new, getting better), most frequent first; fixed ones last.
 */
export function habits(attempts: Attempt[]): Habit[] {
  const all = analysedAttempts(attempts);
  const window = all.slice(0, INSIGHTS.habitWindow);
  const recent = window.slice(0, INSIGHTS.recentWindow);
  const older = window.slice(INSIGHTS.recentWindow);

  const lastSessions = [...new Set(all.map((a) => a.session_id))].slice(0, INSIGHTS.fixedAfterSessions);
  const inLast = (a: Attempt) => lastSessions.includes(a.session_id);
  const enoughSessions = lastSessions.length === INSIGHTS.fixedAfterSessions;

  const before = all.filter((a) => !inLast(a)).slice(0, INSIGHTS.habitWindow);

  const out: Habit[] = [];
  for (const c of HABIT_CATEGORIES) {
    const seenIn = all.filter((a) => has(a, c));

    // Was a habit before the last few sessions, and hasn't come back in them.
    if (
      enoughSessions &&
      !all.some((a) => inLast(a) && has(a, c)) &&
      before.filter((a) => has(a, c)).length >= INSIGHTS.habitMin
    ) {
      out.push(describe(c, seenIn, window, "fixed"));
      continue;
    }

    if (window.filter((a) => has(a, c)).length < INSIGHTS.habitMin) continue;
    const rate = (xs: Analysed[]) => xs.filter((a) => has(a, c)).length / xs.length;
    let status: HabitStatus = "not moving";
    // Never seen before the newest answers, and there are older answers to compare with.
    if (older.length && seenIn.every((a) => recent.includes(a))) status = "new";
    else if (older.length >= INSIGHTS.habitMin && rate(recent) <= rate(older) * (1 - INSIGHTS.improvingDrop))
      status = "getting better";
    out.push(describe(c, seenIn, window, status));
  }
  return out.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || b.count - a.count);
}

export type TopGap = { kind: "habit"; habit: Habit } | { kind: "topic"; topic: TopicMastery };

/**
 * The one thing to work on: the habit that shows up most in the newest answers
 * (so one that's fading doesn't outrank one that isn't), or,
 * until there are habits, the weakest unmastered topic (lowest recent average,
 * most recently practised on a tie).
 */
export function topGap(found: Habit[], topics: TopicMastery[]): TopGap | null {
  const habit = found
    .filter((h) => h.status !== "fixed")
    .sort((a, b) => b.recentCount - a.recentCount || b.count - a.count)[0];
  if (habit) return { kind: "habit", habit };
  const topic = topics
    .filter((t) => !t.mastered)
    .sort((a, b) => a.recentAverage - b.recentAverage || b.lastPracticed.localeCompare(a.lastPracticed))[0];
  return topic ? { kind: "topic", topic } : null;
}

export interface SkillRow {
  name: string;
  /** 0–10, one decimal. */
  average: number;
  /** Answers it's averaged over. */
  answers: number;
}

export interface SkillProfile {
  domain: Domain;
  rows: SkillRow[];
  /** Answers the profile is built from. */
  answers: number;
  /** The lowest row's name; null when every row is within a point of the others. */
  weakest: string | null;
}

const answeredWithCriteria = (a: Attempt) => !a.skipped && (a.criteria?.length ?? 0) > 0;

/** Domains with enough per-criterion scores for a skill profile, most recently practised first. */
export function skillDomains(attempts: Attempt[]): Domain[] {
  const scored = attempts.filter(answeredWithCriteria).sort(newestFirst);
  const domains = [...new Set(scored.map((a) => a.domain))];
  return domains.filter((d) => scored.filter((a) => a.domain === d).length >= INSIGHTS.skillMin);
}

/**
 * Average score per rubric criterion over the last INSIGHTS.skillWindow answers
 * in a domain, in rubric order. Null until there are INSIGHTS.skillMin of them.
 */
export function skillProfile(attempts: Attempt[], domain: Domain): SkillProfile | null {
  const scored = attempts
    .filter((a) => a.domain === domain && answeredWithCriteria(a))
    .sort(newestFirst)
    .slice(0, INSIGHTS.skillWindow);
  if (scored.length < INSIGHTS.skillMin) return null;

  // Rubric order, as the newest answer lists it; any older names after.
  const names = [...new Set(scored.flatMap((a) => a.criteria!.map((c) => c.name)))];
  const rows = names.map((name) => {
    const scores = scored.flatMap((a) => a.criteria!.filter((c) => c.name === name).map((c) => Number(c.score)));
    return { name, average: round1(mean(scores)), answers: scores.length };
  });
  const sorted = [...rows].sort((a, b) => a.average - b.average);
  const spread = rows.length > 1 ? sorted[sorted.length - 1].average - sorted[0].average : 0;
  return { domain, rows, answers: scored.length, weakest: spread >= 1 ? sorted[0].name : null };
}

export interface DeliverySummary {
  /** Sessions with voice numbers, of the last few. */
  sessions: number;
  /** Averages over the newest few voice sessions. */
  wpm: number | null;
  fillersPerMin: number | null;
  /** The same over the sessions before those, for "down from"; null without enough history. */
  fillersPerMinBefore: number | null;
  /** Fillers per minute per session, oldest first, for the bars. */
  fillerTrend: number[];
  /** Most used fillers across those sessions. */
  topFillers: { word: string; count: number }[];
  grammar: number | null;
  pronunciation: number | null;
  fluency: number | null;
  clarity: number | null;
  pauses: number | null;
  /** Answers and communication scores out of 10, over the same sessions. */
  content: number | null;
  delivery: number | null;
}

const RECENT_DELIVERY = 3;
const TREND_SESSIONS = 6;
const FILLER_SESSIONS = 10;
const TOP_FILLERS = 4;

const avgOf = (xs: (number | null | undefined)[]) => {
  const vals = xs.filter((x): x is number => typeof x === "number");
  return vals.length ? round1(mean(vals)) : null;
};

/** How the user speaks, from the voice numbers kept on recent reports (newest first). Null with none. */
export function deliverySummary(sessions: { report: Report | null }[]): DeliverySummary | null {
  const voiced = sessions
    .map((s) => s.report)
    .filter((r): r is Report & { delivery: DeliveryStats } => !!r?.delivery);
  if (!voiced.length) return null;

  const recent = voiced.slice(0, RECENT_DELIVERY);
  const before = voiced.slice(RECENT_DELIVERY, RECENT_DELIVERY * 2);
  const d = (r: { delivery: DeliveryStats }) => r.delivery;

  const fillerCounts = new Map<string, number>();
  for (const r of voiced.slice(0, FILLER_SESSIONS))
    for (const [word, n] of Object.entries(d(r).fillerCounts)) fillerCounts.set(word, (fillerCounts.get(word) ?? 0) + n);

  return {
    sessions: voiced.length,
    wpm: avgOf(recent.map((r) => d(r).wpm)),
    fillersPerMin: avgOf(recent.map((r) => d(r).fillersPerMin)),
    fillersPerMinBefore: before.length ? avgOf(before.map((r) => d(r).fillersPerMin)) : null,
    fillerTrend: voiced
      .slice(0, TREND_SESSIONS)
      .reverse()
      .map((r) => d(r).fillersPerMin ?? 0),
    topFillers: [...fillerCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_FILLERS)
      .map(([word, count]) => ({ word, count })),
    grammar: avgOf(recent.map((r) => d(r).grammar)),
    pronunciation: avgOf(recent.map((r) => d(r).pronunciation)),
    fluency: avgOf(recent.map((r) => d(r).fluency)),
    clarity: avgOf(recent.map((r) => d(r).clarity)),
    pauses: avgOf(recent.map((r) => d(r).pauses)),
    content: avgOf(recent.map((r) => r.answersScore / 10)),
    delivery: avgOf(recent.map((r) => (r.communicationScore == null ? null : r.communicationScore / 10))),
  };
}

export type GapChange = "improved" | "still there" | "fixed" | "new";

export interface SessionGap {
  category: WeaknessCategory;
  headline: string;
  label: string;
  tip: string;
  change: GapChange;
  /** Answers it showed up in this session, of the analysed answers. */
  now: { count: number; of: number };
  /** The same over the answers before the session (the habit window). */
  before: { count: number; of: number };
  /** Question numbers (1-based) in this session where it showed up. */
  questions: number[];
}

/**
 * What this session did to the user's habits. Each habit going in is improved
 * (clearly less often), fixed (not at all) or still there; a weakness that
 * wasn't a habit shows as new once it's in two or more answers. Most pressing first.
 * Null when the session has no analysed answers.
 */
export function sessionGaps(attempts: Attempt[], sessionId: string): SessionGap[] | null {
  const all = analysedAttempts(attempts);
  const now = all.filter((a) => a.session_id === sessionId);
  if (!now.length) return null;
  const startedAt = now[now.length - 1].created_at;
  const before = all.filter((a) => a.session_id !== sessionId && a.created_at < startedAt).slice(0, INSIGHTS.habitWindow);

  const out: SessionGap[] = [];
  for (const c of HABIT_CATEGORIES) {
    const seenNow = now.filter((a) => has(a, c));
    const countBefore = before.filter((a) => has(a, c)).length;
    const wasHabit = countBefore >= INSIGHTS.habitMin;
    let change: GapChange | null = null;
    if (wasHabit) {
      const rateNow = seenNow.length / now.length;
      const rateBefore = countBefore / before.length;
      change = seenNow.length === 0 ? "fixed" : rateNow <= rateBefore * (1 - INSIGHTS.improvingDrop) ? "improved" : "still there";
    } else if (seenNow.length >= 2) {
      change = "new";
    }
    if (!change) continue;
    out.push({
      category: c,
      ...WEAKNESS_CATEGORIES[c],
      change,
      now: { count: seenNow.length, of: now.length },
      before: { count: countBefore, of: before.length },
      questions: seenNow
        .map((a) => a.question_index)
        .filter((i): i is number => typeof i === "number")
        .map((i) => i + 1)
        .sort((a, b) => a - b),
    });
  }
  const order: Record<GapChange, number> = { "still there": 0, new: 1, improved: 2, fixed: 3 };
  return out.sort((a, b) => order[a.change] - order[b.change] || b.now.count - a.now.count);
}
