import "server-only";
import type { User } from "@supabase/supabase-js";
import { isAnonymous } from "@/lib/auth";
import { type Access, SIGN_UP_MESSAGE, decideAccess, parseTrialSessions } from "@/lib/trial/rules";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Question, SessionConfig } from "@/types";

/**
 * The trial size, cached for a minute per server instance (like rate limits).
 * Saving it in /admin clears the cache on that instance.
 */
const CACHE_MS = 60_000;
let cache: { at: number; trial: number } | null = null;

export async function trialSessions() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.trial;
  const { data, error } = await getSupabaseAdmin().from("lms_app_settings").select("value").eq("key", "trial_sessions").maybeSingle();
  cache = { at: Date.now(), trial: parseTrialSessions(error ? undefined : data?.value) };
  return cache.trial;
}

export function clearTrialCache() {
  cache = null;
}

export type SessionAccess = Access & { anonymous: boolean };

/** Whether the user may start a session now, and how many free ones a visitor has left. */
export async function sessionAccess(user: User): Promise<SessionAccess> {
  const anonymous = isAnonymous(user);
  if (!anonymous) return { ...decideAccess({ anonymous, used: 0, trial: 0 }), anonymous };
  const [trial, usage] = await Promise.all([trialSessions(), getSupabaseAdmin().rpc("lms_billing_usage", { p_user: user.id }).single()]);
  if (usage.error) throw new Error(`trial usage failed: ${usage.error.message}`);
  const used = (usage.data as { used: number }).used ?? 0;
  return { ...decideAccess({ anonymous, used, trial }), anonymous };
}

/** The 402 the session screen turns into the sign-up prompt. */
export function signUpRequiredResponse() {
  return Response.json({ error: SIGN_UP_MESSAGE, signup: true }, { status: 402 });
}

/**
 * Inserts the session row. For a visitor, the trial allowance is checked again
 * in the same transaction (lms_create_session_guarded, migration 0020) so two
 * tabs can't both take the last free session. Null when it ran out meanwhile.
 */
export async function insertSessionGuarded(
  user: User,
  access: SessionAccess,
  config: SessionConfig,
  questions: Question[],
): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin().rpc("lms_create_session_guarded", {
    p_user: user.id,
    p_free_limit: access.trialTotal,
    p_trial: access.anonymous,
    p_config: config,
    p_questions: questions,
  });
  if (error) throw new Error(`creating the session failed: ${error.message}`);
  return (data as string | null) ?? null;
}
