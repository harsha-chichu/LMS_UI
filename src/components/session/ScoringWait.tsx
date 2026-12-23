"use client";

import { useEffect, useState } from "react";
import { WaggleBee } from "@/components/brand/Bee";
import { shuffle } from "@/lib/shuffle";
import { quoteCredit, WAIT_QUOTES } from "@/lib/wait-quotes";

/** Scoring can outlast "up to a minute" (SETTLE_TIMEOUT_MS is two); after this the message says so. */
const LONG_WAIT_MS = 60_000;

/**
 * Shown while a finished session is scored: the bee, how long it takes, and one
 * quote, picked at random, that stays up for the whole wait.
 */
export function ScoringWait() {
  const [quote] = useState(() => shuffle(WAIT_QUOTES)[0]);
  const [long, setLong] = useState(false);

  useEffect(() => {
    const late = window.setTimeout(() => setLong(true), LONG_WAIT_MS);
    return () => window.clearTimeout(late);
  }, []);

  return (
    <>
      <WaggleBee />
      <p className="text-[16px] text-foreground/80">scoring your session…</p>
      <p className="text-[13px] text-subtle">{long ? "still scoring, almost there" : "this can take up to a minute"}</p>
      <div className="mt-4 w-full max-w-[340px] border-t border-line pt-7">
        <figure className="animate-in duration-700 fade-in motion-reduce:animate-none">
          <blockquote className="text-[16px] leading-relaxed text-balance text-foreground/90">“{quote.text}”</blockquote>
          <figcaption className="mt-2.5 text-[13px] text-subtle">{quoteCredit(quote)}</figcaption>
        </figure>
      </div>
    </>
  );
}
