import { describe, expect, it } from "vitest";
import {
  DEFAULT_FREE_SESSIONS,
  decideAccess,
  formatInr,
  freeLimit,
  parseFreeSessions,
  parsePlans,
  paywallMessage,
} from "@/lib/billing/plans";

const free = DEFAULT_FREE_SESSIONS; // 1 without an account, 5 more after signing up
const NOW = Date.parse("2026-12-12T10:00:00Z");
const base = { anonymous: false, staff: false, used: 0, passEndsAt: null, free, now: NOW };

describe("free sessions", () => {
  it("allows one session without an account", () => {
    expect(decideAccess({ ...base, anonymous: true, used: 0 })).toMatchObject({ allowed: true, freeLeft: 1, freeTotal: 1 });
    expect(decideAccess({ ...base, anonymous: true, used: 1 })).toMatchObject({ allowed: false, reason: "trial_used", freeLeft: 0 });
  });

  it("allows six in total once signed up, counting the trial", () => {
    expect(decideAccess({ ...base, used: 1 })).toMatchObject({ allowed: true, freeLeft: 5, freeTotal: 6 });
    expect(decideAccess({ ...base, used: 5 })).toMatchObject({ allowed: true, freeLeft: 1 });
    expect(decideAccess({ ...base, used: 6 })).toMatchObject({ allowed: false, reason: "free_used", freeLeft: 0 });
    expect(decideAccess({ ...base, used: 9 }).freeLeft).toBe(0);
  });

  it("follows the admin's numbers", () => {
    const custom = { anonymous: 2, after_signup: 10 };
    expect(freeLimit(true, false, custom)).toBe(2);
    expect(freeLimit(false, false, custom)).toBe(12);
    expect(decideAccess({ ...base, free: { anonymous: 0, after_signup: 0 }, anonymous: true }).allowed).toBe(false);
  });
});

describe("passes and staff", () => {
  it("an active pass allows sessions past the free ones", () => {
    const access = decideAccess({ ...base, used: 40, passEndsAt: "2026-12-19T10:00:00Z" });
    expect(access).toMatchObject({ allowed: true, reason: null, passEndsAt: "2026-12-19T10:00:00Z" });
  });

  it("an expired pass doesn't", () => {
    const access = decideAccess({ ...base, used: 40, passEndsAt: "2026-12-12T09:59:59Z" });
    expect(access).toMatchObject({ allowed: false, reason: "free_used", passEndsAt: null });
  });

  it("admins and support have no limit", () => {
    expect(freeLimit(false, true, free)).toBeNull();
    expect(decideAccess({ ...base, staff: true, used: 500 })).toMatchObject({ allowed: true, freeLeft: null, freeTotal: null });
  });
});

describe("settings", () => {
  it("uses the defaults when nothing is stored", () => {
    expect(parsePlans(undefined)).toEqual([
      { id: "week", label: "1 week", days: 7, pricePaise: 9900 },
      { id: "month", label: "1 month", days: 30, pricePaise: 29900 },
    ]);
    expect(parseFreeSessions(null)).toEqual(free);
  });

  it("reads stored plans, and falls back per plan when one is broken", () => {
    const plans = parsePlans({ week: { days: 7, price_paise: 14900 }, month: { days: 30, price_paise: 50 } });
    expect(plans[0].pricePaise).toBe(14900);
    // Below Razorpay's ₹1 minimum: ignored.
    expect(plans[1].pricePaise).toBe(29900);
  });

  it("rejects bad free-session values", () => {
    expect(parseFreeSessions({ anonymous: -1, after_signup: 5 })).toEqual(free);
    expect(parseFreeSessions({ anonymous: 2, after_signup: 3 })).toEqual({ anonymous: 2, after_signup: 3 });
  });
});

describe("copy", () => {
  it("formats rupees", () => {
    expect(formatInr(9900)).toBe("₹99");
    expect(formatInr(29950)).toBe("₹299.50");
    expect(formatInr(1_00_000_00)).toBe("₹1,00,000");
  });

  it("names how many sessions signing up unlocks", () => {
    expect(paywallMessage("trial_used")).toBe("you've used your free session. sign up to get 5 more, free.");
    expect(paywallMessage("trial_used", { anonymous: 1, after_signup: 0 })).toBe("you've used your free session. sign up to keep practising.");
    expect(paywallMessage("free_used")).toMatch(/pick a plan/);
  });
});
