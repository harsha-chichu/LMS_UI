import { describe, expect, it } from "vitest";
import { buildReport, emptyNarrative, hasAnswers, type ReportNarrative } from "@/lib/scoring";
import { computeSpeechMetrics } from "@/lib/speech-metrics";
import type { QuestionResult, SessionConfig, Turn } from "@/types";

const config: SessionConfig = { domain: "system-design", difficulty: "medium", count: 3, mode: "text" };

/** What the LLM narrative returns at its lowest: clarity and confidence are clamped to at least 1. */
const lowNarrative: ReportNarrative = {
  summary: "no answers given.",
  strengths: [],
  improvements: [],
  clarity: { level: 2, label: "hard to follow" },
  confidence: { level: 2, label: "hesitant" },
};

const question = (i: number) => ({ id: `q${i}`, text: `question ${i}` });
const skipped = (i: number): QuestionResult => ({ question: question(i), skipped: true, followUps: [] });
const answered = (i: number, score: number): QuestionResult => ({
  question: question(i),
  skipped: false,
  answer: { text: "an answer", mode: "text", durationSec: 0 },
  followUps: [],
  evaluation: { score, feedback: "ok", nextTime: "", needsFollowUp: false, followUp: null },
});

function report(results: QuestionResult[], narrative: ReportNarrative) {
  const turns = results.flatMap((r) => [r.answer, ...r.followUps.map((f) => f.answer)]).filter((t): t is Turn => !!t);
  return buildReport({ id: "s1", config, results, metrics: computeSpeechMetrics(turns), narrative });
}

describe("buildReport", () => {
  it("scores 0 when every question is skipped, whatever the narrative says", () => {
    const r = report([skipped(0), skipped(1), skipped(2)], lowNarrative);
    expect(r.answersScore).toBe(0);
    expect(r.communicationScore).toBeNull();
    expect(r.total).toBe(0);
  });

  it("scores 0 with the empty narrative", () => {
    const r = report([skipped(0), skipped(1)], emptyNarrative());
    expect(r.total).toBe(0);
    expect(r.communicationScore).toBeNull();
  });

  it("still blends in communication once something was answered", () => {
    const r = report([answered(0, 8), skipped(1)], lowNarrative);
    expect(r.answersScore).toBe(40);
    expect(r.communicationScore).toBe(40);
    expect(r.total).toBe(Math.round(40 * 0.7 + 40 * 0.3));
  });
});

describe("hasAnswers", () => {
  it("is false when nothing was answered", () => {
    expect(hasAnswers([skipped(0), skipped(1)])).toBe(false);
  });

  it("counts an answered follow-up", () => {
    const r: QuestionResult = {
      ...skipped(0),
      followUps: [{ question: "why?", skipped: false, answer: { text: "because", mode: "text", durationSec: 0 } }],
    };
    expect(hasAnswers([r])).toBe(true);
  });
});
