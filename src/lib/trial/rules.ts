import { z } from "zod";

/**
 * The free trial. Pure, so the server, the browser and tests share it.
 * Visitors without an account get a few free sessions; signing up (free)
 * lets them keep practising, under the per-user rate limits
 * (src/lib/limits.ts) and the daily AI budget. The number is stored in
 * lms_app_settings (`trial_sessions`, as `{ sessions: n }`) and edited from /admin/system.
 */

/** Sessions a visitor may start before signing up, when nothing is stored. */
export const DEFAULT_TRIAL_SESSIONS = 3;

export const trialSessionsSchema = z.object({ sessions: z.number().int().min(0).max(50) });

export function parseTrialSessions(value: unknown): number {
  const parsed = trialSessionsSchema.safeParse(value);
  return parsed.success ? parsed.data.sessions : DEFAULT_TRIAL_SESSIONS;
}

export type Access = {
  allowed: boolean;
  /** Free sessions a visitor may start before signing up (null = no limit: an account). */
  trialTotal: number | null;
  /** Free sessions left before signing up (null = no limit). */
  trialLeft: number | null;
};

/**
 * Whether the user may start another session: accounts always; visitors while
 * their counted sessions are under the trial limit. `used` counts every session
 * started except ones closed without an answer (lms_billing_usage, migration 0020).
 */
export function decideAccess(args: { anonymous: boolean; used: number; trial: number }): Access {
  if (!args.anonymous) return { allowed: true, trialTotal: null, trialLeft: null };
  const trialLeft = Math.max(0, args.trial - args.used);
  return { allowed: trialLeft > 0, trialTotal: args.trial, trialLeft };
}

export const SIGN_UP_MESSAGE = "you've used your sessions without an account. create a free account to keep going.";
