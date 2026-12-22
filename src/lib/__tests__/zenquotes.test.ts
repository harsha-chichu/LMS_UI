import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchZenQuotes, MAX_QUOTE_LENGTH, parseZenQuotes } from "@/lib/zenquotes";

const item = (q: string, a = "Seneca") => ({ q, a, c: String(q.length), h: "" });
const respond = (body: unknown, status = 200) =>
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));

afterEach(() => vi.unstubAllGlobals());

describe("parseZenQuotes", () => {
  it("keeps the text and author, trimmed", () => {
    expect(parseZenQuotes([item(" Begin. ", "Horace ")])).toEqual([{ text: "Begin.", who: "Horace" }]);
  });

  it("drops errors, long quotes, repeats and malformed entries", () => {
    const error = item("Unauthorized API request, key required. Visit zenquotes.io for documentation.", "zenquotes.io");
    const long = item("a".repeat(MAX_QUOTE_LENGTH + 1));
    expect(parseZenQuotes([error, long, item("Begin."), item("Begin."), { q: 1 }, null])).toHaveLength(1);
    expect(parseZenQuotes({ message: "nope" })).toEqual([]);
  });
});

describe("fetchZenQuotes", () => {
  it("returns the quotes", async () => {
    respond(Array.from({ length: 50 }, (_, i) => item(`Quote ${i}`)));
    expect(await fetchZenQuotes()).toHaveLength(50);
  });

  it("throws when the service fails or sends an error as a quote", async () => {
    respond([], 429);
    await expect(fetchZenQuotes()).rejects.toThrow("429");
    respond([item("Too many requests. Obtain an auth key for unlimited access.", "zenquotes.io")]);
    await expect(fetchZenQuotes()).rejects.toThrow("only 0 usable");
  });
});
