"use client";

import { useEffect, useState } from "react";
import { WaggleBee } from "@/components/brand/Bee";
import { shuffle } from "@/lib/shuffle";
import { QUOTE_MS, quoteCredit, WAIT_QUOTES, type WaitQuote } from "@/lib/wait-quotes";

/** Scoring can outlast "up to a minute" (SETTLE_TIMEOUT_MS is two); after this the message says so. */
const LONG_WAIT_MS = 60_000;

/**
 * Shown while a finished session is scored: the bee, how long it takes, and a
 * new quote every QUOTE_MS, in random order with no repeats until all have shown.
 * The list is fixed when scoring starts, so quotes that load later don't cut one off.
 */
export function ScoringWait({ quotes: source }: { quotes: readonly WaitQuote[] }) {
  const [{ quotes, builtIn }] = useState(() => ({ quotes: shuffle(source), builtIn: source === WAIT_QUOTES }));
  const [index, setIndex] = useState(0);
  const [long, setLong] = useState(false);

  useEffect(() => {
    const next = window.setInterval(() => setIndex((i) => i + 1), QUOTE_MS);
    const late = window.setTimeout(() => setLong(true), LONG_WAIT_MS);
    return () => {
      window.clearInterval(next);
      window.clearTimeout(late);
    };
  }, []);

  const quote = quotes[index % quotes.length];

  return (
    <>
      <WaggleBee />
      <p className="text-[16px] text-foreground/80">scoring your session…</p>
      <p className="text-[13px] text-subtle">{long ? "still scoring, almost there" : "this can take up to a minute"}</p>
      {/* Tall enough for the longest quote on a phone, so the bee doesn't jump when the quote changes. */}
      <div className="mt-4 min-h-[166px] w-full max-w-[340px] border-t border-line pt-7">
        <figure key={index} className="animate-in duration-700 fade-in motion-reduce:animate-none">
          <blockquote className="text-[16px] leading-relaxed text-balance text-foreground/90">“{quote.text}”</blockquote>
          <figcaption className="mt-2.5 text-[13px] text-subtle">{quoteCredit(quote)}</figcaption>
        </figure>
      </div>
      {/* ZenQuotes' free API requires this link. */}
      {!builtIn && (
        <p className="text-[12px] text-faint">
          quotes by{" "}
          <a
            href="https://zenquotes.io/"
            target="_blank"
            rel="noopener"
            className="text-subtle underline underline-offset-2 hover:text-foreground"
          >
            ZenQuotes API
          </a>
        </p>
      )}
    </>
  );
}
