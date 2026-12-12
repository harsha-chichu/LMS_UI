/** Every interview domain, in display order. Zod schemas and the Domain type both come from this list. */
export const DOMAIN_VALUES = [
  "ai-ml",
  "data-science",
  "backend",
  "frontend",
  "system-design",
  "behavioral",
  "finance-accounting",
] as const;

export type Domain = (typeof DOMAIN_VALUES)[number];

export type Difficulty = "easy" | "medium" | "hard";

/**
 * What kind of weakness the evaluator found. The agent tags every weakness with
 * one of these (preppy_eval_agent src/agent/state.py WeaknessCategory); keep the
 * two lists in step. Labels and tips are in WEAKNESS_CATEGORIES (lib/constants).
 */
export const WEAKNESS_CATEGORY_VALUES = [
  "no_tradeoffs",
  "missing_edge_cases",
  "vague_no_example",
  "poor_structure",
  "no_reasoning",
  "shallow",
  "factual_error",
  "off_question",
  "missing_impact",
  "other",
] as const;

export type WeaknessCategory = (typeof WEAKNESS_CATEGORY_VALUES)[number];

/** One rubric criterion's score for an answer, 0–10. */
export interface CriterionScore {
  name: string;
  score: number;
}

export type AnswerMode = "voice" | "text";

export interface SessionConfig {
  domain: Domain;
  difficulty: Difficulty;
  count: number;
  mode: AnswerMode;
  /** Topics to focus on within the domain. Empty or unset means any topic. */
  topics?: string[];
  /** Set on a "try again" session: the finished session it repeats. */
  retryOf?: string;
  /** Set on a session built from the user's unsolved questions. */
  practice?: boolean;
  /** Set on a test built from questions the user picked from their saved list. */
  saved?: boolean;
}

export interface Question {
  id: string;
  text: string;
  /** lms_questions row this came from. Unset on sessions from before the bank. */
  bankId?: string;
  topics?: string[];
}

/** Delivery assessment from the eval agent, when the answer was recorded audio. */
export interface AgentCommunication {
  grammar_score: number;
  pronunciation_score: number;
  fluency_score: number;
  clarity_score: number;
  filler_words_used: string[];
  pause_count: number;
  communication_feedback: string;
}

/** One spoken or typed answer. */
export interface Turn {
  text: string;
  mode: AnswerMode;
  /** Seconds spent speaking. 0 for typed answers. */
  durationSec: number;
  communication?: AgentCommunication | null;
}

export interface Evaluation {
  /** 0–10, one decimal. */
  score: number;
  feedback: string;
  nextTime: string;
  needsFollowUp: boolean;
  followUp: string | null;
  /** A model answer that applies the feedback. Unset on older sessions. */
  suggestedAnswer?: string;
  /** The suggested answer as 3–5 short key points. */
  suggestedPoints?: string[];
  /** A short suggested answer per follow-up, in the same order as the question's followUps ("" if none). */
  followUpAnswers?: string[];
  strengths?: string[];
  weaknesses?: string[];
  /** One category per weakness, same order. Unset on answers scored before categories existed. */
  weaknessTags?: WeaknessCategory[];
  /** Score per rubric criterion. Only the eval agent sends these; unset from the fallback scorer. */
  criteria?: CriterionScore[];
}

export interface FollowUp {
  question: string;
  answer?: Turn;
  skipped: boolean;
}

/** Who is scoring a question, and whether that's finished. */
export interface Scoring {
  engine: "agent" | "claude";
  status: "pending" | "done" | "failed";
  threadId?: string;
  /** Why the last scoring attempt failed, for diagnosing "not scored" answers. */
  error?: string;
}

export interface QuestionResult {
  question: Question;
  skipped: boolean;
  answer?: Turn;
  followUps: FollowUp[];
  evaluation?: Evaluation;
  scoring?: Scoring;
}

export type SessionStatus = "in_progress" | "completed" | "abandoned";

/** A row of the `sessions` table. */
export interface SessionRow {
  id: string;
  user_id?: string;
  config: SessionConfig;
  questions: Question[];
  results: QuestionResult[];
  status: SessionStatus;
  report: Report | null;
  total: number | null;
  created_at: string;
  completed_at: string | null;
}

/** What was measured on a session's spoken answers. */
export interface DeliveryStats {
  /** Spoken answers the numbers come from (follow-ups included). */
  voiceAnswers: number;
  wpm: number | null;
  fillerTotal: number;
  fillersPerMin: number | null;
  fillerCounts: Record<string, number>;
  /** Averages of the agent's 0–10 delivery scores; null when the agent didn't assess the audio. */
  grammar: number | null;
  pronunciation: number | null;
  fluency: number | null;
  clarity: number | null;
  /** Average noticeable pauses per assessed answer; null when not assessed. */
  pauses: number | null;
}

export interface MetricReading {
  /** 0–5 filled bars. */
  level: number;
  label: string;
}

export interface Report {
  id: string;
  createdAt: string;
  config: SessionConfig;
  total: number;
  answersScore: number;
  /** Null when there was nothing to rate it on; the total is then the answers score alone. */
  communicationScore: number | null;
  /** On a "try again" session: the session it repeats and that session's total. */
  previous?: { sessionId: string; total: number };
  followUps: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  /** Raw voice numbers, for trends across sessions. Unset on typed-only sessions and older reports. */
  delivery?: DeliveryStats;
  communication: {
    clarity: MetricReading;
    pace: MetricReading;
    confidence: MetricReading;
    fillers: MetricReading;
    tip: string | null;
  };
  questions: {
    text: string;
    score: number | null;
    mode: AnswerMode | null;
    feedback: string;
    nextTime: string;
    /** What the candidate said or typed. Unset on reports from before this was stored. */
    answer?: string | null;
    followUps?: { question: string; answer: string | null; suggestedAnswer?: string | null }[];
    suggestedAnswer?: string | null;
    suggestedPoints?: string[];
    /**
     * Score the last time this question was answered, before this session:
     * a number, null if it was skipped, unset if it's new (or an older report).
     */
    previousScore?: number | null;
    /** Short bullets from the evaluator. Unset on reports from before they were stored. */
    strengths?: string[];
    weaknesses?: string[];
  }[];
}

export interface Preferences {
  mode: AnswerMode;
  difficulty: Difficulty;
  domain: Domain;
  count: number;
  /** Accent colour as `#rrggbb`; unset means the default honey. */
  accent?: string;
  /** Last topics picked for each domain. */
  topicsByDomain?: Partial<Record<Domain, string[]>>;
}

/** A question the user bookmarked, copied out of its session. */
export interface SavedQuestion {
  id: string;
  session_id: string;
  question_index: number;
  text: string;
  domain: Domain;
  difficulty: Difficulty;
  created_at: string;
}

/** How answers in a domain are scored at one difficulty (from the eval agent). */
export interface ScoringRubric {
  difficulty: Difficulty;
  /** What a strong answer looks like overall at this level. */
  expectations: string;
  /** Weights add up to 1. */
  criteria: { name: string; weight: number; looksFor: string }[];
  /** Not held against you at this level. */
  forgiven: string[];
  /** Always held against you. */
  notForgiven: string[];
}

export type FriendRelation = "none" | "outgoing" | "incoming" | "friends";

export interface UserSearchResult {
  id: string;
  name: string;
  avatar_url: string | null;
  relation: FriendRelation;
}

export interface FriendRequest {
  id: string;
  name: string;
  avatar_url: string | null;
  direction: "incoming" | "outgoing";
}

/** You or an accepted friend, with completed session scores (newest first). */
export interface FriendOverview {
  id: string;
  name: string;
  avatar_url: string | null;
  is_me: boolean;
  sessions: { total: number; completed_at: string }[];
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  /** A free-trial user: signed in without an account (no profile row yet). */
  anonymous: boolean;
  /** Public URL of the uploaded photo; null shows the letter avatar. */
  avatarUrl: string | null;
  preferences: Preferences;
}

export interface SpeechMetrics {
  voiceSeconds: number;
  voiceWords: number;
  wpm: number | null;
  fillerCounts: Record<string, number>;
  fillerTotal: number;
  fillersPerMin: number | null;
  hedges: number;
}
