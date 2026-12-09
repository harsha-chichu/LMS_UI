import { describe, expect, it } from "vitest";
import { HIVE_SLOTS, hiveWeeks, newestSlot, nextSlot, weekStart } from "@/lib/hive-week";

// Wednesday 10 December 2025, mid-afternoon local time.
const NOW = new Date(2025, 11, 10, 15, 0);
const at = (day: number, hour = 12) => new Date(2025, 11, day, hour).toISOString();
const session = (id: string, day: number, total = 60, hour = 12) => ({ id, total, completed_at: at(day, hour) });

describe("weekStart", () => {
  it("is local midnight on the Sunday before", () => {
    expect(weekStart(NOW)).toEqual(new Date(2025, 11, 7));
  });

  it("is that same day on a Sunday", () => {
    expect(weekStart(new Date(2025, 11, 7, 0, 30))).toEqual(new Date(2025, 11, 7));
  });
});

describe("hiveWeeks", () => {
  it("splits this week from last week, oldest first, and ignores anything older", () => {
    const { thisWeek, lastWeek } = hiveWeeks(
      [
        session("wed", 10),
        session("sun", 7, 60, 0),
        session("sat-late", 6, 60, 23),
        session("mon-last", 1),
        { id: "old", total: 60, completed_at: new Date(2025, 10, 29, 12).toISOString() },
      ],
      NOW,
    );
    expect(thisWeek.map((s) => s.id)).toEqual(["sun", "wed"]);
    expect(lastWeek.map((s) => s.id)).toEqual(["mon-last", "sat-late"]);
  });

  it("seals a session at HONEY_SCORE (80) or more", () => {
    const { thisWeek } = hiveWeeks([session("79", 8, 79), session("80", 9, 80)], NOW);
    expect(thisWeek).toEqual([
      { id: "79", sealed: false },
      { id: "80", sealed: true },
    ]);
  });

  it("keeps a busy week's newest sessions, so the latest always has a cell", () => {
    // Nine sessions on Monday, one an hour, handed over newest first as the query returns them.
    const busy = Array.from({ length: 9 }, (_, i) => session(`s${i}`, 8, 60, 8 + i)).reverse();
    const { thisWeek } = hiveWeeks(busy, NOW);
    expect(thisWeek).toHaveLength(HIVE_SLOTS);
    expect(thisWeek.map((s) => s.id)).toEqual(["s2", "s3", "s4", "s5", "s6", "s7", "s8"]);
  });
});

describe("nextSlot / newestSlot", () => {
  it("tends the next empty cell this week, and the last once the week is full", () => {
    expect(nextSlot(0)).toBe(0);
    expect(nextSlot(3)).toBe(3);
    expect(nextSlot(HIVE_SLOTS)).toBe(HIVE_SLOTS - 1);
  });

  it("tends last week's newest cell, or the first when it was empty", () => {
    expect(newestSlot(0)).toBe(0);
    expect(newestSlot(3)).toBe(2);
    expect(newestSlot(HIVE_SLOTS + 2)).toBe(HIVE_SLOTS - 1);
  });
});
