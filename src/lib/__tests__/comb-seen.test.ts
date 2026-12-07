import { afterEach, describe, expect, it, vi } from "vitest";
import { readToday, todayFresh, writeToday } from "@/lib/comb-seen";
import { clearSeen, writeSeen } from "@/lib/milestone-seen";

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

const TODAY = "2026-12-07";

describe("todayFresh", () => {
  it("plays nothing without a record, or with no sessions today", () => {
    expect(todayFresh(null, TODAY, 2)).toBeNull();
    expect(todayFresh({ day: TODAY, count: 0 }, TODAY, 0)).toBeNull();
  });

  it("fills an empty cell for the day's first session", () => {
    expect(todayFresh({ day: TODAY, count: 0 }, TODAY, 1)).toBe("first");
    // Last seen on an earlier day: today's cell was empty then.
    expect(todayFresh({ day: "2026-12-05", count: 3 }, TODAY, 1)).toBe("first");
  });

  it("pulses for another session the same day", () => {
    expect(todayFresh({ day: TODAY, count: 1 }, TODAY, 2)).toBe("more");
  });

  it("plays nothing when the count hasn't gone up", () => {
    expect(todayFresh({ day: TODAY, count: 2 }, TODAY, 2)).toBeNull();
    expect(todayFresh({ day: TODAY, count: 3 }, TODAY, 2)).toBeNull();
  });
});

describe("today record storage", () => {
  it("round-trips and ignores malformed values", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    expect(readToday("u1")).toBeNull();
    writeToday("u1", { day: TODAY, count: 2 });
    expect(readToday("u1")).toEqual({ day: TODAY, count: 2 });
    storage.setItem("beprep-today:u2", '{"day":1}');
    expect(readToday("u2")).toBeNull();
    storage.setItem("beprep-today:u3", "not json");
    expect(readToday("u3")).toBeNull();
  });

  it("is cleared on sign-out with the milestone records", () => {
    const storage = memoryStorage();
    vi.stubGlobal("localStorage", storage);
    writeToday("u1", { day: TODAY, count: 1 });
    writeSeen("u1", ["sessions-1"]);
    storage.setItem("lms-accent", "honey");
    clearSeen();
    expect(readToday("u1")).toBeNull();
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
    expect(readToday("u1")).toBeNull();
    expect(() => writeToday("u1", { day: TODAY, count: 1 })).not.toThrow();
  });
});
