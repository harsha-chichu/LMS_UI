import "server-only";
import type { User } from "@supabase/supabase-js";
import { accessFor } from "@/lib/admin/access";
import { isAnonymous } from "@/lib/auth";
import { type Access, type FreeSessions, type Plan, decideAccess, freeLimit, paywallMessage, parseFreeSessions, parsePlans } from "@/lib/billing/plans";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { Question, SessionConfig } from "@/types";

/**
 * Plans and free-session counts, cached for a minute per server instance
 * (like rate limits). Saving them in /admin clears the cache on that instance.
 */
const CACHE_MS = 60_000;
let cache: { at: number; plans: Plan[]; free: FreeSessions } | null = null;

export async function billingSettings() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache;
  const { data, error } = await getSupabaseAdmin()
    .from("lms_app_settings")
    .select("key, value")
    .in("key", ["plans", "free_sessions"]);
  const get = (key: string) => (error ? undefined : data?.find((r) => r.key === key)?.value);
  cache = { at: Date.now(), plans: parsePlans(get("plans")), free: parseFreeSessions(get("free_sessions")) };
  return cache;
}

export function clearBillingCache() {
  cache = null;
}

/** Admins and support practise without limits. */
async function isStaff(user: User) {
  if (isAnonymous(user)) return false;
  const { data } = await getSupabaseAdmin().from("lms_profiles").select("role, suspended_at").eq("id", user.id).maybeSingle();
  return accessFor(user.email, data) !== null;
}

export type SessionAccess = Access & { anonymous: boolean; staff: boolean; free: FreeSessions };

/** Whether the user may start a session now, and how many free ones are left. */
export async function sessionAccess(user: User): Promise<SessionAccess> {
  const anonymous = isAnonymous(user);
  const [settings, staff, usage] = await Promise.all([
    billingSettings(),
    isStaff(user),
    getSupabaseAdmin().rpc("lms_billing_usage", { p_user: user.id }).single(),
  ]);
  if (usage.error) throw new Error(`billing usage failed: ${usage.error.message}`);
  const row = usage.data as { used: number; pass_ends_at: string | null };
  const access = decideAccess({ anonymous, staff, used: row.used ?? 0, passEndsAt: row.pass_ends_at, free: settings.free });
  return { ...access, anonymous, staff, free: settings.free };
}

/** The 402 the session screen turns into the paywall. */
export function paywallResponse(access: SessionAccess) {
  const reason = access.reason ?? (access.anonymous ? "trial_used" : "free_used");
  return Response.json({ error: paywallMessage(reason, access.free), paywall: { reason } }, { status: 402 });
}

/**
 * Inserts the session row, re-checking the free allowance in the same
 * transaction (lms_create_session_guarded, migration 0020) so two tabs can't
 * both take the last free session. Null when the allowance ran out meanwhile.
 */
export async function insertSessionGuarded(
  user: User,
  access: SessionAccess,
  config: SessionConfig,
  questions: Question[],
): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin().rpc("lms_create_session_guarded", {
    p_user: user.id,
    p_free_limit: freeLimit(access.anonymous, access.staff, access.free),
    p_trial: access.anonymous,
    p_config: config,
    p_questions: questions,
  });
  if (error) throw new Error(`creating the session failed: ${error.message}`);
  return (data as string | null) ?? null;
}

/** Tag on the public plans page's data; saving plans in /admin revalidates it. */
export const PUBLIC_PLANS_TAG = "public-plans";
