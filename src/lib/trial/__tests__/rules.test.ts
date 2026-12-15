import { describe, expect, it } from "vitest";
import { DEFAULT_TRIAL_SESSIONS, decideAccess, parseTrialSessions } from "@/lib/trial/rules";

describe("decideAccess", () => {
  it("never limits an account", () => {
    expect(decideAccess({ anonymous: false, used: 500, trial: 3 })).toEqual({ allowed: true, trialTotal: null, trialLeft: null });
  });

  it("lets a visitor start sessions until the trial is used", () => {
    expect(decideAccess({ anonymous: true, used: 0, trial: 3 })).toEqual({ allowed: true, trialTotal: 3, trialLeft: 3 });
    expect(decideAccess({ anonymous: true, used: 2, trial: 3 })).toEqual({ allowed: true, trialTotal: 3, trialLeft: 1 });
    expect(decideAccess({ anonymous: true, used: 3, trial: 3 })).toEqual({ allowed: false, trialTotal: 3, trialLeft: 0 });
    expect(decideAccess({ anonymous: true, used: 7, trial: 3 })).toEqual({ allowed: false, trialTotal: 3, trialLeft: 0 });
  });

  it("asks a visitor to sign up straight away when the trial is 0", () => {
    expect(decideAccess({ anonymous: true, used: 0, trial: 0 }).allowed).toBe(false);
  });
});

describe("parseTrialSessions", () => {
  it("defaults to 3", () => {
    expect(DEFAULT_TRIAL_SESSIONS).toBe(3);
    expect(parseTrialSessions(undefined)).toBe(3);
    expect(parseTrialSessions({ anonymous: 1 })).toBe(3);
    expect(parseTrialSessions(5)).toBe(3);
    expect(parseTrialSessions({ sessions: -1 })).toBe(3);
    expect(parseTrialSessions({ sessions: 1.5 })).toBe(3);
  });

  it("reads a stored number", () => {
    expect(parseTrialSessions({ sessions: 5 })).toBe(5);
    expect(parseTrialSessions({ sessions: 0 })).toBe(0);
  });
});
