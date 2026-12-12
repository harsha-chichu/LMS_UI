"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { friendlyAuthError } from "@/lib/auth-errors";
import { getSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Starts the free trial: an anonymous Supabase sign-in (no email, no password),
 * then setup. Someone already signed in, trial or account, just goes to setup.
 * Signing up later turns this same user into an account, so the trial session
 * and its report stay theirs.
 */
export function useStartTrial() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startTrial() {
    setPending(true);
    setError(null);
    const auth = getSupabase().auth;
    const { data } = await auth.getSession();
    if (!data.session) {
      const { error: err } = await auth.signInAnonymously();
      if (err) {
        setError(friendlyAuthError(err));
        setPending(false);
        return;
      }
    }
    router.push("/setup");
    router.refresh();
  }

  return { startTrial, pending, error };
}

/** "try a free session": a plain text button, for the auth screens. */
export function TryFreeLink({ className }: { className?: string }) {
  const { startTrial, pending, error } = useStartTrial();
  return (
    <>
      <button
        type="button"
        onClick={startTrial}
        disabled={pending}
        className={cn("text-brand hover:brightness-110 disabled:opacity-60", className)}
      >
        {pending ? "starting your free session…" : "try a free session first, no sign-up"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-[13px] text-brand">
          {error}
        </p>
      )}
    </>
  );
}
