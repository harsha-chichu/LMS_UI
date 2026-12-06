import { describe, expect, it } from "vitest";
import { milestones } from "@/lib/stats";

describe("milestones", () => {
  it("names the last step reached and the next one, with what each takes", () => {
    const { items, reached } = milestones({ sessions: 12, solved: 31, streak: 4, best: 72 });
    expect(reached).toBe(7);
    expect(items.filter((m) => m.done).map((m) => [m.label, m.detail])).toEqual([
      ["busy bee", "10 sessions"],
      ["honey pot", "25 solved"],
      ["buzzing", "3-day streak"],
      ["golden", "score 70+"],
    ]);
    expect(items.filter((m) => !m.done).map((m) => [m.label, m.detail])).toEqual([
      ["forager", "12 of 25 sessions"],
      ["full comb", "31 of 50 solved"],
      ["worker bee", "7-day streak · longest 4"],
      ["pure honey", "score 80+ · best 72"],
    ]);
  });

  it("starts with the first flight and stops at the top of each ladder", () => {
    const start = milestones({ sessions: 0, solved: 0, streak: 0, best: 0 });
    expect(start.reached).toBe(0);
    expect(start.items[0]).toMatchObject({ label: "first flight", detail: "finish your first session", progress: 0 });

    const top = milestones({ sessions: 150, solved: 250, streak: 90, best: 95 });
    expect(top.items.map((m) => m.label)).toEqual(["hive legend", "golden hive", "unstoppable swarm", "royal jelly"]);
    expect(top.items.every((m) => m.done)).toBe(true);
  });
});
