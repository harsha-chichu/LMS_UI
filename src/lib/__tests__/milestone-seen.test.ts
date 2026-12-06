import { afterEach, describe, expect, it, vi } from "vitest";
import { clearSeen, newlyReached, readSeen, settle, writeSeen } from "@/lib/milestone-seen";

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("newlyReached", () => {
  it("celebrates nothing when there's no record yet", () => {
    expect(newlyReached(["sessions-1", "streak-3"], null)).toEqual([]);
  });

  it("returns only the keys not seen before, in order", () => {
    expect(newlyReached(["sessions-10", "solved-25", "streak-3"], ["sessions-1", "streak-3"])).toEqual([
      "sessions-10",
      "solved-25",
    ]);
    expect(newlyReached(["streak-3"], ["streak-3"])).toEqual([]);
  });

  it("celebrates the first milestone after an empty record, and nothing when none are reached", () => {
    expect(newlyReached(["sessions-1"], [])).toEqual(["sessions-1"]);
    expect(newlyReached([], ["sessions-1"])).toEqual([]);
  });

  it("never re-celebrates a lower rung when a count drops back", () => {
    // Seen only the top rung (first visit at 30), then the streak falls to 14.
    expect(newlyReached(["streak-14"], ["streak-30"])).toEqual([]);
    expect(newlyReached(["streak-60"], ["streak-30"])).toEqual(["streak-60"]);
  });
});

describe("settle", () => {
  it("records a first visit silently", () => {
    expect(settle(["sessions-1", "streak-3"], null)).toEqual({ fresh: [], write: ["sessions-1", "streak-3"] });
  });

  it("writes nothing when nothing is new", () => {
    expect(settle(["sessions-1"], ["sessions-1"])).toEqual({ fresh: [], write: null });
    expect(settle(["streak-14"], ["streak-30"])).toEqual({ fresh: [], write: null });
  });

  it("merges new keys into the record and keeps the ones already seen", () => {
    expect(settle(["sessions-10"], ["sessions-1", "best-70"])).toEqual({
      fresh: ["sessions-10"],
      write: ["sessions-1", "best-70", "sessions-10"],
    });
  });
});

describe("readSeen / writeSeen", () => {
  it("round-trips per user", () => {
    vi.stubGlobal("localStorage", memoryStorage());
    expect(readSeen("u1")).toBeNull();
    writeSeen("u1", ["sessions-1"]);
    expect(readSeen("u1")).toEqual(["sessions-1"]);
    expect(readSeen("u2")).toBeNull();
  });

  it("treats corrupt data as no record", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    storage.setItem("beprep-milestones:u1", "{not json");
    expect(readSeen("u1")).toBeNull();
    storage.setItem("beprep-milestones:u1", JSON.stringify([1, 2]));
    expect(readSeen("u1")).toBeNull();
  });

  it("clears every account's record and nothing else", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    writeSeen("u1", ["a-1"]);
    writeSeen("u2", ["a-1"]);
    storage.setItem("lms-accent", "honey");
    clearSeen();
    expect(readSeen("u1")).toBeNull();
    expect(readSeen("u2")).toBeNull();
    expect(storage.getItem("lms-accent")).toBe("honey");
  });

  it("doesn't throw when storage is unavailable", () => {
    const broken = memoryStorage();
    broken.getItem = () => {
      throw new Error("denied");
    };
    broken.setItem = () => {
      throw new Error("quota");
    };
    vi.stubGlobal("localStorage", broken);
    expect(readSeen("u1")).toBeNull();
    expect(() => writeSeen("u1", ["a"])).not.toThrow();
    expect(() => clearSeen()).not.toThrow();
  });
});
