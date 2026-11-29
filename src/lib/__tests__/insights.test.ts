import { describe, expect, it } from "vitest";
import { deliverySummary, habits, sessionGaps, skillDomains, skillProfile, topGap } from "@/lib/insights";
import { type Attempt, topicMastery, topicTrend } from "@/lib/mastery";
import type { DeliveryStats, Report, WeaknessCategory } from "@/types";

/**
 * Attempt n is n minutes after a fixed start, so a higher n is newer.
 * Answers fall into sessions of five (1–5 are s1, 6–10 are s2, ...) unless `extra` says otherwise.
 */
function attempt(n: number, tags: WeaknessCategory[] | null, extra: Partial<Attempt> = {}): Attempt {
  return {
    question_id: `q${n}`,
    session_id: `s${Math.ceil(n / 5)}`,
    domain: "system-design",
    difficulty: "medium",
    topics: ["caching"],
    score: 5,
    skipped: false,
    created_at: new Date(Date.UTC(2026, 0, 1, 0, n)).toISOString(),
    weaknesses: tags && tags.map((category) => ({ category, text: `${category} in ${n}` })),
    criteria: [],
    question_index: 0,
    question_text: `question ${n}`,
    ...extra,
  };
}

/** n attempts numbered from `from`, each tagged by `tag(i)`. */
const run = (from: number, n: number, tag: (i: number) => WeaknessCategory[] | null, extra?: Partial<Attempt>) =>
  Array.from({ length: n }, (_, i) => attempt(from + i, tag(i), extra));

describe("habits", () => {
  it("needs habitMin answers and ignores untagged, skipped and 'other' ones", () => {
    const found = habits([
      ...run(1, 2, () => ["no_tradeoffs"]),
      attempt(3, null),
      attempt(4, ["no_tradeoffs"], { skipped: true }),
      ...run(5, 5, () => ["other"]),
    ]);
    expect(found).toEqual([]);
  });

  it("counts answers in the window and keeps the newest evidence", () => {
    const [h] = habits(run(1, 6, (i) => (i % 2 ? ["no_tradeoffs"] : [])));
    expect(h).toMatchObject({ category: "no_tradeoffs", label: "skips the trade-offs", count: 3, of: 6, status: "not moving" });
    // Newest first: attempt 6 had it, 5 didn't.
    expect(h.recent).toEqual([true, false, true, false, true, false]);
    expect(h.evidence.map((e) => e.text)).toEqual(["no_tradeoffs in 6", "no_tradeoffs in 4"]);
    expect(h.evidence[0]).toMatchObject({ sessionId: "s2", questionIndex: 0, questionText: "question 6" });
    expect(h.topics).toEqual(["caching"]);
  });

  it("marks a habit new when it only shows up in the newest answers", () => {
    const found = habits([...run(1, 10, () => []), ...run(11, 10, (i) => (i < 3 ? ["missing_edge_cases"] : []))]);
    expect(found[0]).toMatchObject({ category: "missing_edge_cases", status: "new" });
  });

  it("marks a habit getting better when its recent rate drops by a third", () => {
    const found = habits([...run(1, 10, () => ["vague_no_example"]), ...run(11, 10, (i) => (i < 3 ? ["vague_no_example"] : []))]);
    expect(found[0]).toMatchObject({ category: "vague_no_example", status: "getting better", count: 13 });
  });

  it("marks a past habit fixed once it's gone from the last sessions", () => {
    const later = ["x", "y", "z"].map((id, i) => attempt(6 + i, [], { session_id: id }));
    const found = habits([...run(1, 5, () => ["poor_structure"]), ...later]);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ category: "poor_structure", status: "fixed" });
  });

  it("doesn't call anything fixed without enough sessions", () => {
    const found = habits([...run(1, 3, () => ["poor_structure"], { session_id: "a" }), ...run(4, 3, () => [], { session_id: "b" })]);
    expect(found[0].status).toBe("not moving");
  });

  it("lists active habits before fixed ones, most frequent first", () => {
    const found = habits([
      ...run(1, 4, () => ["poor_structure"]),
      // Each in its own session, so poor_structure has been gone for three sessions.
      ...run(5, 6, (i) => (i < 4 ? ["no_tradeoffs", "shallow"] : ["no_tradeoffs"])).map((a, i) => ({ ...a, session_id: `t${i}` })),
    ]);
    expect(found.map((h) => [h.category, h.status])).toEqual([
      ["no_tradeoffs", "not moving"],
      ["shallow", "not moving"],
      ["poor_structure", "fixed"],
    ]);
  });
});

describe("topGap", () => {
  const topics = topicMastery([
    attempt(1, null, { topics: ["apis"], score: 6 }),
    attempt(2, null, { topics: ["caching"], score: 3 }),
  ]);

  it("picks the most frequent active habit", () => {
    const found = habits(run(1, 5, () => ["no_tradeoffs"]));
    expect(topGap(found, topics)).toMatchObject({ kind: "habit", habit: { category: "no_tradeoffs" } });
  });

  it("ranks by the newest answers, so a fading habit doesn't outrank a steady one", () => {
    // no_tradeoffs: all 10 older answers, 2 of the newest 10. shallow: 4 of the newest 10.
    const found = habits([
      ...run(1, 10, () => ["no_tradeoffs"]),
      ...run(11, 10, (i) => (i < 2 ? ["no_tradeoffs", "shallow"] : i < 4 ? ["shallow"] : [])),
    ]);
    expect(found.find((h) => h.category === "no_tradeoffs")).toMatchObject({ count: 12, recentCount: 2, status: "getting better" });
    expect(topGap(found, topics)).toMatchObject({ kind: "habit", habit: { category: "shallow" } });
  });

  it("falls back to the weakest topic without habits", () => {
    expect(topGap([], topics)).toMatchObject({ kind: "topic", topic: { topic: "caching" } });
    expect(topGap([], [])).toBeNull();
  });
});

describe("skillProfile", () => {
  const scored = (n: number, tradeoffs: number, domain: Attempt["domain"] = "system-design") =>
    attempt(n, [], {
      domain,
      criteria: [
        { name: "architecture", score: 8 },
        { name: "trade-offs", score: tradeoffs },
      ],
    });

  it("waits for skillMin answers with criterion scores", () => {
    expect(skillProfile([scored(1, 3), scored(2, 4), attempt(3, [])], "system-design")).toBeNull();
  });

  it("averages each criterion in rubric order and flags the weakest", () => {
    const p = skillProfile([scored(1, 3), scored(2, 4), scored(3, 5), scored(4, 2, "backend")], "system-design")!;
    expect(p.rows).toEqual([
      { name: "architecture", average: 8, answers: 3 },
      { name: "trade-offs", average: 4, answers: 3 },
    ]);
    expect(p.weakest).toBe("trade-offs");
    expect(skillDomains([scored(1, 3), scored(2, 4), scored(3, 5), scored(4, 2, "backend")])).toEqual(["system-design"]);
  });

  it("flags nothing when the criteria are within a point", () => {
    expect(skillProfile([scored(1, 7.5), scored(2, 7.5), scored(3, 7.5)], "system-design")!.weakest).toBeNull();
  });
});

describe("topicTrend", () => {
  const trend = (scores: number[]) => {
    const [t] = topicMastery(scores.map((score, i) => attempt(i + 1, null, { score })));
    return { t, trend: topicTrend(t) };
  };

  it("keeps the last scores oldest first", () => {
    expect(trend([1, 2, 3, 4, 5, 6]).t.history).toEqual([2, 3, 4, 5, 6]);
  });

  it("tells new, stuck, improving, steady and mastered apart", () => {
    expect(trend([4]).trend).toBe("new");
    expect(trend([4, 4.5, 4.2]).trend).toBe("stuck");
    expect(trend([3.5, 5, 6.2]).trend).toBe("improving");
    expect(trend([4, 4.6]).trend).toBe("steady");
    expect(trend([8, 9]).trend).toBe("mastered");
  });
});

describe("deliverySummary", () => {
  const stats = (fillersPerMin: number, extra: Partial<DeliveryStats> = {}): DeliveryStats => ({
    voiceAnswers: 3,
    wpm: 150,
    fillerTotal: 6,
    fillersPerMin,
    fillerCounts: { um: 3, like: 1 },
    grammar: 8,
    pronunciation: 7,
    fluency: 6,
    clarity: 7,
    pauses: 4,
    ...extra,
  });
  const session = (delivery?: DeliveryStats) => ({
    report: { answersScore: 62, communicationScore: 73, ...(delivery ? { delivery } : {}) } as Report,
  });

  it("is null without voice sessions", () => {
    expect(deliverySummary([session(), { report: null }])).toBeNull();
  });

  it("averages the newest sessions and compares fillers with the ones before", () => {
    const d = deliverySummary([session(stats(2)), session(), session(stats(4)), session(stats(3)), session(stats(6)), session(stats(6))])!;
    expect(d.sessions).toBe(5);
    expect(d.fillersPerMin).toBe(3);
    expect(d.fillersPerMinBefore).toBe(6);
    expect(d.fillerTrend).toEqual([6, 6, 3, 4, 2]);
    expect(d.topFillers).toEqual([
      { word: "um", count: 15 },
      { word: "like", count: 5 },
    ]);
    expect(d).toMatchObject({ grammar: 8, fluency: 6, content: 6.2, delivery: 7.3 });
  });
});

describe("sessionGaps", () => {
  const history = run(1, 10, (i) => (i < 6 ? ["no_tradeoffs", "missing_edge_cases"] : ["poor_structure"]));
  const session = (tags: WeaknessCategory[][]) =>
    tags.map((t, i) => attempt(100, t, { session_id: "now", question_id: `n${i}`, question_index: i }));

  it("is null for a session with no analysed answers", () => {
    expect(sessionGaps(history, "missing")).toBeNull();
  });

  it("sorts habits into still there, improved and fixed, and flags new ones", () => {
    const gaps = sessionGaps(
      [
        ...history,
        ...session([["missing_edge_cases", "shallow"], ["missing_edge_cases", "shallow"], ["no_tradeoffs"], [], [], [], [], [], [], []]),
      ],
      "now",
    )!;
    expect(gaps.map((g) => [g.category, g.change])).toEqual([
      ["shallow", "new"],
      ["missing_edge_cases", "improved"],
      ["no_tradeoffs", "improved"],
      ["poor_structure", "fixed"],
    ]);
    expect(gaps.find((g) => g.category === "missing_edge_cases")).toMatchObject({
      now: { count: 2, of: 10 },
      before: { count: 6, of: 10 },
      questions: [1, 2],
    });
  });

  it("calls a habit still there when its rate holds", () => {
    const gaps = sessionGaps([...history, ...session([["no_tradeoffs"], ["no_tradeoffs"], []])], "now")!;
    expect(gaps[0]).toMatchObject({ category: "no_tradeoffs", change: "still there" });
  });
});
