import { describe, expect, it } from "vitest";
import type { AgentEvaluationResult } from "@/lib/agent/client";
import { toEvaluation } from "@/lib/agent/map";
import { deliveryStats } from "@/lib/scoring";
import { attemptInsights, cleanCriteria, tagWeaknesses, toCategory } from "@/lib/weaknesses";
import type { AgentCommunication, QuestionResult, SpeechMetrics } from "@/types";

describe("tagWeaknesses", () => {
  it("keeps tags in step when blank weaknesses are dropped and trims both to max", () => {
    expect(tagWeaknesses([" a ", "", "b", "c"], ["no_tradeoffs", "shallow", "factual_error", "poor_structure"], 2)).toEqual({
      weaknesses: ["a", "b"],
      weaknessTags: ["no_tradeoffs", "factual_error"],
    });
  });

  it("turns missing and unknown tags into other", () => {
    expect(tagWeaknesses(["a", "b"], ["rambling"]).weaknessTags).toEqual(["other", "other"]);
    expect(toCategory(42)).toBe("other");
  });

  it("leaves weaknessTags out when the scorer sent none", () => {
    expect(tagWeaknesses(["a"], undefined)).toEqual({ weaknesses: ["a"] });
  });
});

describe("cleanCriteria", () => {
  it("drops bad entries and clamps and rounds scores", () => {
    expect(
      cleanCriteria([
        { name: " trade-offs ", score: 3.84 },
        { name: "depth", score: 14 },
        { name: "", score: 5 },
        { name: "x", score: "nope" },
      ]),
    ).toEqual([
      { name: "trade-offs", score: 3.8 },
      { name: "depth", score: 10 },
    ]);
    expect(cleanCriteria(undefined)).toEqual([]);
  });
});

describe("attemptInsights", () => {
  it("pairs weaknesses with their tags, like the database trigger", () => {
    expect(
      attemptInsights({
        score: 5,
        feedback: "",
        nextTime: "",
        needsFollowUp: false,
        followUp: null,
        weaknesses: ["no cost named", "no example"],
        weaknessTags: ["no_tradeoffs"],
        criteria: [{ name: "trade-offs", score: 3 }],
      }),
    ).toEqual({
      weaknesses: [
        { category: "no_tradeoffs", text: "no cost named" },
        { category: "other", text: "no example" },
      ],
      criteria: [{ name: "trade-offs", score: 3 }],
    });
  });

  it("stores nothing for untagged answers", () => {
    expect(attemptInsights(undefined)).toEqual({ weaknesses: null, criteria: [] });
  });
});

describe("toEvaluation", () => {
  const base: AgentEvaluationResult = {
    score: 6,
    is_correct: true,
    feedback: "ok",
    strengths: [],
    weaknesses: ["Skipped the cost of caching."],
    followup_evaluation: null,
  };

  it("maps the agent's categories and criterion scores", () => {
    const e = toEvaluation({
      ...base,
      weakness_categories: ["no_tradeoffs"],
      criterion_scores: [{ name: "trade-offs", score: 3.84 }],
    });
    expect(e.weaknessTags).toEqual(["no_tradeoffs"]);
    expect(e.criteria).toEqual([{ name: "trade-offs", score: 3.8 }]);
  });

  it("works with an older agent that sends neither", () => {
    const e = toEvaluation(base);
    expect(e.weaknesses).toEqual(base.weaknesses);
    expect(e.weaknessTags).toBeUndefined();
    expect(e.criteria).toBeUndefined();
  });
});

describe("deliveryStats", () => {
  const metrics: SpeechMetrics = {
    voiceSeconds: 120,
    voiceWords: 300,
    wpm: 150,
    fillerCounts: { um: 4, like: 2 },
    fillerTotal: 6,
    fillersPerMin: 3,
    hedges: 0,
  };
  const comm = (n: number): AgentCommunication => ({
    grammar_score: n,
    pronunciation_score: n,
    fluency_score: n,
    clarity_score: n,
    filler_words_used: [],
    pause_count: n,
    communication_feedback: "",
  });
  const result = (mode: "voice" | "text", c?: AgentCommunication): QuestionResult => ({
    question: { id: "q", text: "q" },
    skipped: false,
    answer: { text: "a", mode, durationSec: 10, communication: c ?? null },
    followUps: [],
  });

  it("is null for a typed-only session", () => {
    expect(deliveryStats([result("text")], metrics)).toBeNull();
  });

  it("keeps the raw numbers and averages the agent's scores", () => {
    expect(deliveryStats([result("voice", comm(6)), result("voice", comm(8)), result("text")], metrics)).toEqual({
      voiceAnswers: 2,
      wpm: 150,
      fillerTotal: 6,
      fillersPerMin: 3,
      fillerCounts: { um: 4, like: 2 },
      grammar: 7,
      pronunciation: 7,
      fluency: 7,
      clarity: 7,
      pauses: 7,
    });
  });

  it("leaves the agent's scores null when it didn't assess the audio", () => {
    expect(deliveryStats([result("voice")], metrics)?.grammar).toBeNull();
  });
});
