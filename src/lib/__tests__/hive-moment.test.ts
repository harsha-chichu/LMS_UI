import { afterEach, describe, expect, it, vi } from "vitest";
import { celebrateInHive, clearHiveMoment, readHiveMoment, subscribeHiveMoment } from "@/lib/hive-moment";

afterEach(() => clearHiveMoment());

describe("hive moment", () => {
  it("holds the session to celebrate until cleared", () => {
    expect(readHiveMoment()).toBeNull();
    celebrateInHive("s1", 1000);
    expect(readHiveMoment()).toEqual({ sessionId: "s1", at: 1000 });
    clearHiveMoment();
    expect(readHiveMoment()).toBeNull();
  });

  it("tells subscribers when it changes, but not when the same session is set again", () => {
    const notify = vi.fn();
    const unsubscribe = subscribeHiveMoment(notify);
    celebrateInHive("s1", 1000);
    celebrateInHive("s1", 2000);
    expect(notify).toHaveBeenCalledTimes(1);
    expect(readHiveMoment()?.at).toBe(1000);
    clearHiveMoment();
    clearHiveMoment();
    expect(notify).toHaveBeenCalledTimes(2);
    unsubscribe();
    celebrateInHive("s2");
    expect(notify).toHaveBeenCalledTimes(2);
  });
});
