"use client";

import useSWR, { mutate } from "swr";

/** What /api/access returns. */
export type AccessStatus = {
  anonymous: boolean;
  /** Free sessions before signing up (null for accounts: no limit). */
  trialTotal: number | null;
  trialLeft: number | null;
};

/** A 402 from starting a session: the visitor's free sessions are used up. */
export class SignUpRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SignUpRequiredError";
  }
}

const ACCESS_KEY = "access:status";

export const useAccessStatus = () =>
  useSWR(
    ACCESS_KEY,
    async () => {
      const res = await fetch("/api/access");
      const body = (await res.json().catch(() => ({}))) as AccessStatus & { error?: string };
      if (!res.ok) throw new Error(body.error ?? `request failed (${res.status})`);
      return body;
    },
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

/** Refresh the free sessions left, e.g. after a session starts. */
export const refreshAccess = () => mutate(ACCESS_KEY);

// ---- the sign-up prompt ----
// One dialog for the whole app (SignUpPromptHost in the app layout), opened by
// whichever button tried to start a session. SWR's cache holds the state.

const PROMPT_KEY = "access:signup-prompt";

export const showSignUpPrompt = (open: boolean) => mutate(PROMPT_KEY, open, false);
export const useSignUpPrompt = () => useSWR<boolean>(PROMPT_KEY, null).data ?? false;
