import "server-only";
import { operationFromPath, recordUsage } from "@/lib/admin/usage";
import type { AgentCommunication, Difficulty } from "@/types";

/**
 * HTTP client for the Python eval agent (agents/eval_agent/server.py).
 * Every call throws on network or HTTP failure so callers can fall back to
 * the built-in Claude evaluator.
 */

export interface AgentEvaluationResult {
  score: number;
  is_correct: boolean;
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  followup_evaluation: string | null;
  /** Older agent builds don't send this. */
  suggested_answer?: string | null;
  suggested_points?: string[];
  /** One per follow-up asked, in order. Older agent builds don't send this. */
  followup_suggestions?: { question: string; suggested_answer: string }[];
  /** One per weakness, same order. Older agent builds don't send this. */
  weakness_categories?: string[];
  /** One per rubric criterion. Older agent builds don't send this. */
  criterion_scores?: { name: string; score: number }[];
}

export interface AgentRun {
  thread_id: string;
  status: "running" | "pending_followup" | "scoring" | "completed" | "failed";
  followup_question: string | null;
  transcript: string | null;
  communication: AgentCommunication | null;
  result: AgentEvaluationResult | null;
  error: string | null;
}

const BASE = process.env.EVAL_AGENT_URL?.replace(/\/$/, "");

/**
 * Calls the user waits on. The agent answers once its follow-up gate decides
 * (one LLM call, plus transcription for a recording sent without text) and
 * gives up at 40s itself, so this only trips when the agent is down or stuck -
 * then we fall back to Claude instead of leaving the user waiting.
 */
const INTERACTIVE_TIMEOUT_MS = 45_000;

/** One short LLM call; if the agent is slow, Claude is the better use of the wait. */
const SUMMARY_TIMEOUT_MS = 30_000;
const TOKEN = process.env.EVAL_AGENT_TOKEN;

/**
 * Reachability check for /admin/system. Any HTTP answer counts as reachable;
 * only network errors and timeouts count as down.
 */
export async function pingAgent(): Promise<{ configured: boolean; reachable: boolean; status?: number; ms?: number; error?: string }> {
  if (!BASE || !TOKEN) return { configured: false, reachable: false };
  const started = Date.now();
  try {
    const res = await fetch(`${BASE}/health`, {
      headers: { "x-agent-token": TOKEN },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return { configured: true, reachable: true, status: res.status, ms: Date.now() - started };
  } catch (err) {
    return { configured: true, reachable: false, ms: Date.now() - started, error: err instanceof Error ? err.message : String(err) };
  }
}

export function agentEnabled() {
  return Boolean(BASE && TOKEN);
}

export interface AgentSummary {
  summary: string;
  strengths: string[];
  improvements: string[];
  clarity: { level: number; label: string };
  confidence: { level: number; label: string };
}

export interface SummaryRequest {
  domain: string;
  difficulty: Difficulty;
  questions: {
    question: string;
    skipped: boolean;
    answer?: { text: string; mode: string };
    followups: { question: string; answer?: { text: string; mode: string } }[];
    score?: number;
    feedback?: string;
  }[];
  metrics: { wpm: number | null; fillers_total: number; fillers_per_min: number | null; hedges: number };
}

/** End-of-session summary from the agent. Throws on failure so the caller can fall back to Claude. */
export async function summarize(input: SummaryRequest): Promise<AgentSummary> {
  if (!BASE || !TOKEN) throw new Error("eval agent not configured");
  const res = await fetch(`${BASE}/summaries`, {
    method: "POST",
    headers: { "x-agent-token": TOKEN, "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
    signal: AbortSignal.timeout(SUMMARY_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`eval agent /summaries → ${res.status} ${await res.text().catch(() => "")}`);
  return (await res.json()) as AgentSummary;
}

/** How answers in a domain are scored at one difficulty (agent: GET /rubrics). */
export interface AgentRubric {
  topic: string;
  difficulty: Difficulty;
  criteria: { name: string; weight: number; looks_for: string }[];
  expectations: string;
  forgiven: string[];
  not_forgiven: string[];
  answer_words: string;
  key_points: number;
}

/** The rubric the agent scores with. Throws on failure; the setup screen then just hides it. */
export async function fetchRubric(domain: string, difficulty: Difficulty): Promise<AgentRubric> {
  if (!BASE || !TOKEN) throw new Error("eval agent not configured");
  const query = new URLSearchParams({ domain, difficulty });
  const res = await fetch(`${BASE}/rubrics?${query}`, {
    headers: { "x-agent-token": TOKEN },
    // Rubrics only change when the agent is redeployed.
    next: { revalidate: 3600 },
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`eval agent /rubrics → ${res.status}`);
  return (await res.json()) as AgentRubric;
}

/**
 * A failed agent call. `final` is true when retrying can't help: the run itself
 * failed, or the agent doesn't know it (restarted, or the run expired). Timeouts,
 * network errors and 5xx responses are not final.
 */
export class AgentError extends Error {
  constructor(
    message: string,
    public final: boolean,
  ) {
    super(message);
  }
}

async function call(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<AgentRun> {
  if (!BASE || !TOKEN) throw new AgentError("eval agent not configured", true);
  const started = Date.now();
  const operation = `${init.method ?? "GET"} ${operationFromPath(path)}`;
  try {
    const run = await send(path, init);
    recordUsage({ kind: "agent", operation, ok: true, latencyMs: Date.now() - started });
    return run;
  } catch (err) {
    recordUsage({
      kind: "agent",
      operation,
      ok: false,
      latencyMs: Date.now() - started,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

async function send(path: string, init: RequestInit & { timeoutMs?: number }): Promise<AgentRun> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...init.headers, "x-agent-token": TOKEN ?? "" },
      cache: "no-store",
      signal: AbortSignal.timeout(init.timeoutMs ?? 120_000),
    });
  } catch (err) {
    throw new AgentError(`eval agent ${path}: ${err instanceof Error ? err.message : String(err)}`, false);
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    // 4xx won't change on a retry (unknown run, bad token, wrong state); 5xx might.
    throw new AgentError(`eval agent ${path} → ${res.status} ${detail}`.trim(), res.status < 500);
  }
  const run = (await res.json()) as AgentRun;
  if (run.status === "failed") throw new AgentError(`eval agent run failed: ${run.error ?? "unknown"}`, true);
  return run;
}

function form(fields: Record<string, string | undefined>, audio?: Blob | null) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) if (value) body.set(key, value);
  if (audio) body.set("audio", audio, `answer.${audio.type.includes("mp4") ? "m4a" : "webm"}`);
  return body;
}

export function startEvaluation(input: {
  question: string;
  difficulty: Difficulty;
  domain: string;
  answer?: string;
  audio?: Blob | null;
  user_id?: string;
  userId?: string;
}) {
  const { audio, userId, user_id, ...fields } = input;
  const uid = user_id ?? userId;
  return call("/evaluations", {
    method: "POST",
    timeoutMs: INTERACTIVE_TIMEOUT_MS,
    body: form({ ...fields, ...(uid ? { user_id: uid } : {}) }, audio),
  });
}

export function answerFollowUp(
  threadId: string,
  input: { answer?: string; audio?: Blob | null; user_id?: string; userId?: string }
) {
  const uid = input.user_id ?? input.userId;
  return call(`/evaluations/${threadId}/followup`, {
    method: "POST",
    timeoutMs: INTERACTIVE_TIMEOUT_MS,
    body: form({ answer: input.answer, ...(uid ? { user_id: uid } : {}) }, input.audio),
  });
}

export function skipFollowUp(threadId: string) {
  return call(`/evaluations/${threadId}/skip-followup`, { method: "POST", timeoutMs: INTERACTIVE_TIMEOUT_MS });
}

export function getEvaluation(threadId: string) {
  return call(`/evaluations/${threadId}`, { timeoutMs: 10_000 });
}
