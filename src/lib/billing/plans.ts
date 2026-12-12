import { z } from "zod";

/**
 * Plans, free sessions and the paywall rule. Pure, so the server, the browser
 * and tests share it. Prices and free-session counts are stored in
 * lms_app_settings (`plans`, `free_sessions`) and edited from /admin/system;
 * these are the defaults when nothing is stored.
 */

export const PLAN_IDS = ["week", "month"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export type Plan = { id: PlanId; label: string; days: number; pricePaise: number };

export const PLAN_LABELS: Record<PlanId, string> = { week: "1 week", month: "1 month" };

export const DEFAULT_PLAN_SETTINGS: Record<PlanId, { days: number; price_paise: number }> = {
  week: { days: 7, price_paise: 9900 },
  month: { days: 30, price_paise: 29900 },
};

/** Sessions without an account, then how many more signing up unlocks. */
export const DEFAULT_FREE_SESSIONS = { anonymous: 1, after_signup: 5 };
export type FreeSessions = typeof DEFAULT_FREE_SESSIONS;

const planValue = z.object({
  days: z.number().int().min(1).max(366),
  // Razorpay's minimum is ₹1 (100 paise).
  price_paise: z.number().int().min(100).max(10_000_000),
});

export const plansSettingSchema = z.object({ week: planValue, month: planValue });
export const freeSessionsSchema = z.object({
  anonymous: z.number().int().min(0).max(50),
  after_signup: z.number().int().min(0).max(500),
});

/** The plans to sell, from the stored setting (falls back per plan to the defaults). */
export function parsePlans(value: unknown): Plan[] {
  const stored = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  return PLAN_IDS.map((id) => {
    const parsed = planValue.safeParse(stored[id]);
    const v = parsed.success ? parsed.data : DEFAULT_PLAN_SETTINGS[id];
    return { id, label: PLAN_LABELS[id], days: v.days, pricePaise: v.price_paise };
  });
}

export function parseFreeSessions(value: unknown): FreeSessions {
  const parsed = freeSessionsSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_FREE_SESSIONS;
}

/** "₹99", or "₹99.50" when there are paise. */
export function formatInr(paise: number) {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

export type PaywallReason = "trial_used" | "free_used";

export type Access = {
  allowed: boolean;
  /** Why not, when not allowed. */
  reason: PaywallReason | null;
  /** Free sessions this account may start in all (null = no limit: staff). */
  freeTotal: number | null;
  /** Free sessions left (null = no limit). */
  freeLeft: number | null;
  /** When the user's pass ends, if they have one. */
  passEndsAt: string | null;
};

/** How many sessions the user may start for free; null for admins and support. */
export function freeLimit(anonymous: boolean, staff: boolean, free: FreeSessions): number | null {
  if (staff) return null;
  return anonymous ? free.anonymous : free.anonymous + free.after_signup;
}

/**
 * Whether the user may start another session: staff always; anyone with a pass
 * until it ends; otherwise while counted sessions are under the free limit.
 * `used` counts every session started except ones closed without an answer.
 */
export function decideAccess(args: {
  anonymous: boolean;
  staff: boolean;
  used: number;
  passEndsAt: string | null;
  free: FreeSessions;
  now?: number;
}): Access {
  const { anonymous, staff, used, free, now = Date.now() } = args;
  const passEndsAt = args.passEndsAt && new Date(args.passEndsAt).getTime() > now ? args.passEndsAt : null;
  const limit = freeLimit(anonymous, staff, free);
  const freeLeft = limit === null ? null : Math.max(0, limit - used);
  const allowed = limit === null || passEndsAt !== null || (freeLeft ?? 0) > 0;
  return {
    allowed,
    reason: allowed ? null : anonymous ? "trial_used" : "free_used",
    freeTotal: limit,
    freeLeft,
    passEndsAt,
  };
}

/** What the paywall says, with the configured number of sessions signing up unlocks. */
export function paywallMessage(reason: PaywallReason, free: FreeSessions = DEFAULT_FREE_SESSIONS) {
  if (reason === "free_used") return "you've used your free sessions. pick a plan to keep practising.";
  const n = free.after_signup;
  return n > 0
    ? `you've used your free session. sign up to get ${n} more, free.`
    : "you've used your free session. sign up to keep practising.";
}
