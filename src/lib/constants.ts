import type { Difficulty, Domain, Preferences, WeaknessCategory } from "@/types";

export const DOMAINS: { value: Domain; label: string; short: string }[] = [
  { value: "ai-ml", label: "AI / ML", short: "ai/ml" },
  { value: "data-science", label: "Data science", short: "data science" },
  { value: "backend", label: "Backend", short: "backend" },
  { value: "frontend", label: "Frontend", short: "frontend" },
  { value: "system-design", label: "System design", short: "system design" },
  { value: "behavioral", label: "Behavioral", short: "behavioral" },
  { value: "finance-accounting", label: "Finance & accounting", short: "finance" },
];

/** Curated topics per domain. The fallback question bank is tagged with these. */
export const TOPICS = {
  "ai-ml": ["ml fundamentals", "deep learning", "llms & rag", "evaluation", "mlops & production", "responsible ai"],
  "data-science": ["statistics", "experimentation", "product analytics", "modeling", "causal inference"],
  backend: ["apis", "databases", "reliability", "performance", "distributed systems", "security"],
  frontend: ["javascript", "css & layout", "react & state", "performance", "accessibility", "architecture"],
  "system-design": ["fundamentals", "data & storage", "messaging & real-time", "reliability", "large-scale products"],
  behavioral: ["about you", "conflict", "failure & mistakes", "leadership & influence", "prioritization", "growth & feedback"],
  "finance-accounting": [
    "accounting & standards",
    "financial analysis",
    "corporate finance & valuation",
    "audit & assurance",
    "governance, risk & compliance",
    "direct tax",
    "gst & indirect tax",
  ],
} as const satisfies Record<Domain, readonly string[]>;

export const MAX_TOPICS = 5;
/** Most questions a test from the saved list can have. */
export const MAX_SAVED_TEST = 10;
export const MAX_TOPIC_LENGTH = 40;

/** "rag, evaluation +1" — short enough for a one-line summary. */
export function topicsShort(topics: string[] | undefined, max = 2) {
  if (!topics?.length) return null;
  const shown = topics.slice(0, max).join(", ");
  return topics.length > max ? `${shown} +${topics.length - max}` : shown;
}

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export const DIFFICULTY_HINT: Record<Difficulty, string> = {
  easy: "fundamentals, no follow-ups",
  medium: "follow-ups when an answer is thin",
  hard: "a follow-up on every answer",
};

export const QUESTION_COUNTS = [3, 5, 8, 10];

export const DEFAULT_PREFERENCES: Preferences = {
  mode: "voice",
  difficulty: "medium",
  domain: "ai-ml",
  count: 5,
};

/** How sessions adapt to what the user is weak at (src/lib/questions/pick.ts, src/lib/mastery.ts). */
export const ADAPTIVE = {
  /** Per-question score (0–10) that counts as a good answer. */
  masteryScore: 8,
  /** A topic is mastered after this many attempts... */
  masteryMinAttempts: 2,
  /** ...averaging masteryScore or more over this many recent attempts. */
  masteryWindow: 3,
  /** Share of each session spent on weak topics, and on reviewing mastered ones. The rest is unseen questions. */
  weakShare: 0.6,
  reviewShare: 0.15,
  /** Questions from this many recent sessions are never repeated. */
  recentSessions: 5,
  /** A mastered topic comes back for review after this many days. */
  reviewAfterDays: 21,
};

/** Answer content vs. delivery weighting for the final score. */
export const ANSWER_WEIGHT = 0.7;
export const COMMUNICATION_WEIGHT = 0.3;

/**
 * "Pure honey": the score that earns a bee on the report's ring and a wax cap
 * on the session's cell in the hive (the "pure honey" milestone's bar).
 */
export const HONEY_SCORE = 80;

export function domainShort(domain: Domain) {
  return DOMAINS.find((d) => d.value === domain)?.short ?? domain;
}

export function domainLabel(domain: Domain) {
  return DOMAINS.find((d) => d.value === domain)?.label ?? domain;
}

/**
 * How each weakness category reads to the user: as the #1 gap's headline, as a habit's label,
 * and the one-line fix shown with it.
 * Keyed by the eval agent's categories (WEAKNESS_CATEGORY_VALUES in types).
 */
export const WEAKNESS_CATEGORIES: Record<WeaknessCategory, { headline: string; label: string; tip: string }> = {
  no_tradeoffs: {
    headline: "you skip the trade-offs",
    label: "skips the trade-offs",
    tip: "after each choice, add one sentence: “this costs us X, and I accept it because Y.”",
  },
  missing_edge_cases: {
    headline: "you miss the edge cases",
    label: "misses edge cases",
    tip: "before you finish, ask yourself “what breaks this?” and name one case out loud.",
  },
  vague_no_example: {
    headline: "you stay vague",
    label: "stays vague, no example",
    tip: "follow the definition with “for example…” and walk one real case through it.",
  },
  poor_structure: {
    headline: "your answers lack structure",
    label: "answer has no structure",
    tip: "open with a one-line summary, then cover your points in that order.",
  },
  no_reasoning: {
    headline: "you say what, not why",
    label: "says what, not why",
    tip: "for every claim, add the “because”: why it works, or why you chose it.",
  },
  shallow: {
    headline: "your answers stay thin",
    label: "too thin for the level",
    tip: "check the level's rubric before you start, and cover each thing it asks for.",
  },
  factual_error: {
    headline: "you get facts wrong",
    label: "gets facts wrong",
    tip: "slow down on definitions and numbers; say less, but say it right.",
  },
  off_question: {
    headline: "you drift from the question",
    label: "drifts from the question",
    tip: "repeat the question in your first sentence, and come back to it at the end.",
  },
  missing_impact: {
    headline: "your stories skip the result",
    label: "no result or impact",
    tip: "end every story with the outcome: a number if you can, and what you learned.",
  },
  other: {
    headline: "a few different gaps",
    label: "other gaps",
    tip: "read the model answer for these and note what it covers that you didn't.",
  },
};

/** When a weakness category counts as a habit, and how its status is judged (see lib/insights.ts). */
export const INSIGHTS = {
  /** Answers looked at for habits, newest first. */
  habitWindow: 20,
  /** A category is a habit once it shows up in this many of those answers. */
  habitMin: 3,
  /** "new" and "getting better" compare the newest half of the window with the older half. */
  recentWindow: 10,
  /** "getting better": the recent rate is at least this much lower than the older rate. */
  improvingDrop: 1 / 3,
  /** "fixed": a past habit that hasn't shown up in this many of the latest sessions. */
  fixedAfterSessions: 3,
  /** Skill profile: answers with criterion scores, per domain, newest first. */
  skillWindow: 10,
  /** ...and how many it needs before it shows. */
  skillMin: 3,
  /** Topic trends: scores kept per topic. */
  trendLength: 5,
  /** "stuck": this many tries without gaining stuckGain... */
  stuckAttempts: 3,
  stuckGain: 0.5,
  /** "improving": the latest score is at least this much above the first. */
  improvingGain: 1,
} as const;
