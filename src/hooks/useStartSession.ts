"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SignUpRequiredError, showSignUpPrompt } from "@/lib/trial/client";
import { createSession, practiceSession, retrySession, savedTestSession } from "@/lib/data";
import type { AnswerMode, Difficulty, Domain, SessionConfig } from "@/types";

/**
 * Creates a session and opens it. `pending` covers both the request and the
 * navigation, and clears once the session screen has rendered — so a page kept
 * alive by cacheComponents isn't stuck on "preparing…" when the user comes back.
 *
 * When a visitor's free sessions are used up, the sign-up prompt opens
 * (SignUpPromptHost, in the app layout).
 */
export function useStartSession() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const [error, setError] = useState<string | null>(null);

  /** New questions with these settings. */
  const start = (config: SessionConfig) => open(() => createSession(config));
  /** The same questions as a finished session. */
  const retry = (sessionId: string) => open(() => retrySession(sessionId));
  /** Questions the user tried at this level but hasn't solved yet. */
  const practise = (domain: Domain, difficulty: Difficulty, mode: AnswerMode) =>
    open(() => practiceSession(domain, difficulty, mode));
  /** A test on questions picked from the saved list. */
  const fromSaved = (savedIds: string[], mode: AnswerMode) => open(() => savedTestSession(savedIds, mode));

  async function open(create: () => Promise<string>) {
    setCreating(true);
    setError(null);
    try {
      const id = await create();
      // Cleared inside the transition, so the button stays pending until the new page shows.
      startNavigation(() => {
        setCreating(false);
        router.push(`/session/${id}`);
      });
    } catch (err) {
      if (err instanceof SignUpRequiredError) {
        void showSignUpPrompt(true);
        setCreating(false);
        return;
      }
      setError(err instanceof Error ? err.message : "couldn't prepare your questions. try again.");
      setCreating(false);
    }
  }

  return { start, retry, practise, fromSaved, pending: creating || navigating, error };
}
