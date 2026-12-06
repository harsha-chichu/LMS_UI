import { afterEach, describe, expect, it, vi } from "vitest";
import { newlyReached, readSeen, writeSeen } from "@/lib/milestone-seen";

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
  });
});
