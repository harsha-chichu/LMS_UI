import { describe, expect, it } from "vitest";
import { milestoneInput, reportCelebration } from "@/lib/celebrate";
import type { Attempt } from "@/lib/mastery";

const session = (id: string, total: number, day = 1) => ({
  id,
  total,
  completed_at: `2026-12-${String(day).padStart(2, "0")}T12:00:00`,
});

const attempt = (question_id: string, score: number): Attempt =>
  ({
    question_id,
    session_id: "s",
    domain: "frontend",
    difficulty: "easy",
    topics: [],
    score,
    skipped: false,
    created_at: "2026-12-01T12:00:00",
  }) as Attempt;

describe("milestoneInput", () => {
  it("counts sessions, solved questions, the longest streak and the best total", () => {
    const sessions = [session("c", 70, 3), session("b", 82, 2), session("a", 60, 1)];
    const attempts = [attempt("q1", 8), attempt("q1", 9), attempt("q2", 5), attempt("q3", 7)];
    expect(milestoneInput(sessions, attempts)).toEqual({ sessions: 3, solved: 2, streak: 3, best: 82 });
  });
});

describe("reportCelebration", () => {
  const seenAll = ["sessions-1", "best-60", "best-70", "best-80", "best-90", "streak-3", "solved-10"];

  it("celebrates nothing for a session it can't find", () => {
    expect(reportCelebration({ sessionId: "x", sessions: [session("a", 90)], attempts: [], seen: [] })).toEqual({
      personalBest: null,
      milestones: [],
    });
  });

  it("calls no personal best on the very first session", () => {
    const result = reportCelebration({ sessionId: "a", sessions: [session("a", 75)], attempts: [], seen: seenAll });
    expect(result.personalBest).toBeNull();
  });

  it("finds a personal best against earlier sessions only", () => {
    const sessions = [session("new", 78, 3), session("old", 72, 2), session("older", 64, 1)];
    const result = reportCelebration({ sessionId: "new", sessions, attempts: [], seen: seenAll });
    expect(result.personalBest).toEqual({ previous: 72 });
  });

  it("doesn't count a tie or a lower score", () => {
    const tie = [session("new", 72, 2), session("old", 72, 1)];
    expect(reportCelebration({ sessionId: "new", sessions: tie, attempts: [], seen: seenAll }).personalBest).toBeNull();
    const lower = [session("new", 60, 2), session("old", 72, 1)];
    expect(reportCelebration({ sessionId: "new", sessions: lower, attempts: [], seen: seenAll }).personalBest).toBeNull();
  });

  it("lists reached milestones not yet seen, and none without a record", () => {
    const sessions = [session("new", 81, 2), session("old", 50, 1)];
    const seen = ["sessions-1"];
    const fresh = reportCelebration({ sessionId: "new", sessions, attempts: [], seen }).milestones.map((m) => m.key);
    expect(fresh).toEqual(["best-80"]);
    expect(reportCelebration({ sessionId: "new", sessions, attempts: [], seen: null }).milestones).toEqual([]);
  });

  it("celebrates first flight on the very first session, even with no record", () => {
    const first = reportCelebration({ sessionId: "a", sessions: [session("a", 55)], attempts: [], seen: null });
    expect(first.milestones.map((m) => m.key)).toEqual(["sessions-1"]);
    expect(first.personalBest).toBeNull();
  });
});
