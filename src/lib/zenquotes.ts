import type { WaitQuote } from "@/lib/wait-quotes";

/**
 * Quotes from ZenQuotes (https://docs.zenquotes.io/zenquotes-documentation/).
 * The free API returns 50 random quotes, refreshed hourly, allows 5 requests per
 * 30 seconds per IP, and requires a visible link back (ScoringWait.tsx shows it).
 * Picking a keyword, such as inspiration, needs a paid key.
 */
const QUOTES_URL = "https://zenquotes.io/api/quotes";

/** Longest quote that fits the wait screen and can be read in QUOTE_MS. */
export const MAX_QUOTE_LENGTH = 140;
/** Fewer usable quotes than this counts as a failure: the built-in list is better. */
const MIN_QUOTES = 10;

/**
 * The usable quotes in a response. Errors arrive as a quote too, with
 * zenquotes.io as its author ("Unauthorized API request, key required…").
 */
export function parseZenQuotes(data: unknown): WaitQuote[] {
  if (!Array.isArray(data)) return [];
  const byText = new Map<string, WaitQuote>();
  for (const item of data) {
    const text = typeof item?.q === "string" ? item.q.trim() : "";
    const who = typeof item?.a === "string" ? item.a.trim() : "";
    if (!text || !who || who.toLowerCase() === "zenquotes.io" || text.length > MAX_QUOTE_LENGTH) continue;
    byText.set(text, { text, who });
  }
  return [...byText.values()];
}

/** Cached for an hour across all users, so ZenQuotes sees about one request an hour. Throws when it's down. */
export async function fetchZenQuotes(): Promise<WaitQuote[]> {
  const res = await fetch(QUOTES_URL, { signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`zenquotes → ${res.status}`);
  const quotes = parseZenQuotes(await res.json());
  if (quotes.length < MIN_QUOTES) throw new Error(`zenquotes → only ${quotes.length} usable quotes`);
  return quotes;
}
