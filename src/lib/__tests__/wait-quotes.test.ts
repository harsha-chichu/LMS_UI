import { describe, expect, it } from "vitest";
import { shuffle } from "@/lib/shuffle";
import { QUOTE_MS, quoteCredit, WAIT_QUOTES } from "@/lib/wait-quotes";
import { SETTLE_TIMEOUT_MS } from "@/lib/sessions/engine";

describe("WAIT_QUOTES", () => {
  it("has no duplicates, and credits every quote", () => {
    expect(new Set(WAIT_QUOTES.map((q) => q.text)).size).toBe(WAIT_QUOTES.length);
    for (const q of WAIT_QUOTES) expect(quoteCredit(q)).not.toBe("");
  });

  it("keeps quotes short enough to read before the next one", () => {
    for (const q of WAIT_QUOTES) expect(q.text.length, q.text).toBeLessThanOrEqual(120);
  });

  it("lasts through the longest wait for scores without repeating", () => {
    expect(WAIT_QUOTES.length * QUOTE_MS).toBeGreaterThan(SETTLE_TIMEOUT_MS);
  });
});

describe("quoteCredit", () => {
  it("names the show, unless it's the character's own name", () => {
    expect(quoteCredit({ text: "", who: "Rock Lee", from: "Naruto" })).toBe("Rock Lee · Naruto");
    expect(quoteCredit({ text: "", who: "Rocky Balboa", from: "Rocky Balboa" })).toBe("Rocky Balboa");
    expect(quoteCredit({ text: "", who: "Seneca" })).toBe("Seneca");
  });
});

describe("shuffle", () => {
  it("keeps every item and leaves the original alone", () => {
    const items = [1, 2, 3, 4, 5];
    expect(shuffle(items).sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5]);
  });
});
