import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ---- shared mocks ----
const user = { id: "11111111-1111-1111-1111-111111111111", email: "sam@example.com", is_anonymous: false };
const auth = vi.hoisted(() => ({ current: null as null | Record<string, unknown> }));
vi.mock("@/lib/auth", () => ({
  isAnonymous: (u: { is_anonymous?: boolean } | null) => u?.is_anonymous === true,
  requireUser: async () => ({ ok: true, user: auth.current, supabase: serverClient }),
  requireMember: async () =>
    auth.current?.is_anonymous
      ? { ok: false, response: Response.json({ error: "sign up to use this" }, { status: 401 }) }
      : { ok: true, user: auth.current, supabase: serverClient },
}));

// The RLS-scoped client: only the settings read before a session starts.
const serverClient = {
  from: () => ({ select: () => ({ in: async () => ({ data: [], error: null }) }) }),
};

// The service-role client: rpc calls are recorded and answered per test.
const db = vi.hoisted(() => ({
  rpc: vi.fn(),
  payment: null as null | { id: string },
  inserted: [] as unknown[],
}));
vi.mock("@/lib/supabase/admin", () => {
  const chain = () => {
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.eq = () => q;
    q.in = async () => ({ data: [], error: null });
    q.maybeSingle = async () => ({ data: db.payment, error: null });
    q.insert = async (row: unknown) => {
      db.inserted.push(row);
      return { error: null };
    };
    q.update = () => q;
    return q;
  };
  return {
    getSupabaseAdmin: () => ({
      from: chain,
      rpc: (name: string, args: unknown) => {
        const result = db.rpc(name, args);
        const p = Promise.resolve(result);
        return Object.assign(p, { single: () => p, maybeSingle: () => p });
      },
    }),
  };
});
// Work after the response (saving preferences) needs a real request scope.
vi.mock("next/server", async (original) => ({ ...(await original<typeof import("next/server")>()), after: vi.fn() }));
vi.mock("@/lib/admin/spend", () => ({ getSpendToday: async () => 0 }));
vi.mock("@/lib/rate-limit", () => ({
  takeRateLimit: async () => true,
  limitFor: async () => 30,
  rateLimited: (m: string) => Response.json({ error: m }, { status: 429 }),
}));
vi.mock("@/lib/questions/pick", () => ({
  pickQuestions: async () => [{ id: "q1", text: "what is a closure?" }],
}));

const { POST: startSession } = await import("@/app/api/sessions/route");
const { POST: webhook } = await import("@/app/api/billing/webhook/route");
const { POST: verify } = await import("@/app/api/billing/verify/route");
const { POST: createOrderRoute } = await import("@/app/api/billing/orders/route");

const config = { domain: "frontend", difficulty: "easy", count: 3, mode: "text" };
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });

function usage(used: number, passEndsAt: string | null = null) {
  db.rpc.mockImplementation((name: string) => {
    if (name === "lms_billing_usage") return { data: { used, pass_ends_at: passEndsAt }, error: null };
    if (name === "lms_create_session_guarded") return { data: "22222222-2222-2222-2222-222222222222", error: null };
    return { data: null, error: null };
  });
}

beforeEach(() => {
  auth.current = { ...user };
  db.rpc.mockReset();
  db.payment = null;
  db.inserted = [];
});

describe("POST /api/sessions paywall", () => {
  it("starts a session while free sessions are left", async () => {
    usage(3);
    const res = await startSession(post("http://x/api/sessions", config));
    expect(res.status).toBe(200);
    expect((await res.json()).id).toBe("22222222-2222-2222-2222-222222222222");
    const call = db.rpc.mock.calls.find(([n]) => n === "lms_create_session_guarded")!;
    expect(call[1]).toMatchObject({ p_user: user.id, p_free_limit: 6, p_trial: false });
  });

  it("answers 402 free_used once six are used, before picking questions", async () => {
    usage(6);
    const res = await startSession(post("http://x/api/sessions", config));
    expect(res.status).toBe(402);
    expect(await res.json()).toMatchObject({ paywall: { reason: "free_used" } });
    expect(db.rpc.mock.calls.some(([n]) => n === "lms_create_session_guarded")).toBe(false);
  });

  it("answers 402 trial_used for a trial user after one", async () => {
    auth.current = { ...user, email: undefined, is_anonymous: true };
    usage(1);
    const res = await startSession(post("http://x/api/sessions", config));
    expect(res.status).toBe(402);
    expect(await res.json()).toMatchObject({ paywall: { reason: "trial_used" }, error: expect.stringContaining("5 more") });
  });

  it("lets a pass holder through, and marks trial sessions", async () => {
    usage(50, new Date(Date.now() + 86_400_000).toISOString());
    expect((await startSession(post("http://x/api/sessions", config))).status).toBe(200);

    auth.current = { ...user, is_anonymous: true };
    usage(0);
    expect((await startSession(post("http://x/api/sessions", config))).status).toBe(200);
    const call = db.rpc.mock.calls.filter(([n]) => n === "lms_create_session_guarded").at(-1)!;
    expect(call[1]).toMatchObject({ p_free_limit: 1, p_trial: true });
  });

  it("answers 402 when the last free session was taken by another tab meanwhile", async () => {
    usage(5);
    db.rpc.mockImplementation((name: string) =>
      name === "lms_billing_usage" ? { data: { used: 5, pass_ends_at: null }, error: null } : { data: null, error: null },
    );
    const res = await startSession(post("http://x/api/sessions", config));
    expect(res.status).toBe(402);
  });
});

describe("POST /api/billing/webhook", () => {
  const secret = "whsec_test";
  const event = (name: string) =>
    JSON.stringify({ event: name, payload: { payment: { entity: { id: "pay_1", order_id: "order_1", error_description: "declined" } } } });
  const sig = (body: string) => createHmac("sha256", secret).update(body).digest("hex");

  beforeEach(() => {
    process.env.RAZORPAY_WEBHOOK_SECRET = secret;
    db.rpc.mockReturnValue({ data: null, error: null });
  });

  it("rejects a bad signature without touching the database", async () => {
    const body = event("payment.captured");
    const res = await webhook(post("http://x/api/billing/webhook", body, { "x-razorpay-signature": "nope" }));
    expect(res.status).toBe(400);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("activates the pass on payment.captured", async () => {
    const body = event("payment.captured");
    const res = await webhook(post("http://x/api/billing/webhook", body, { "x-razorpay-signature": sig(body) }));
    expect(res.status).toBe(200);
    expect(db.rpc).toHaveBeenCalledWith("lms_activate_pass", { p_order_id: "order_1", p_payment_id: "pay_1" });
  });

  it("records payment.failed", async () => {
    const body = event("payment.failed");
    await webhook(post("http://x/api/billing/webhook", body, { "x-razorpay-signature": sig(body) }));
    expect(db.rpc).toHaveBeenCalledWith("lms_payment_failed", { p_order_id: "order_1", p_payment_id: "pay_1", p_error: "declined" });
  });

  it("asks Razorpay to retry when the database fails", async () => {
    db.rpc.mockReturnValue({ data: null, error: { message: "down" } });
    const body = event("order.paid");
    const res = await webhook(post("http://x/api/billing/webhook", body, { "x-razorpay-signature": sig(body) }));
    expect(res.status).toBe(500);
  });
});

describe("POST /api/billing/verify", () => {
  const keySecret = "key_secret_test";
  const body = (signature: string) => ({ razorpay_order_id: "order_1", razorpay_payment_id: "pay_1", razorpay_signature: signature });
  const good = createHmac("sha256", keySecret).update("order_1|pay_1").digest("hex");

  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_1";
    process.env.RAZORPAY_KEY_SECRET = keySecret;
  });

  it("rejects a forged signature", async () => {
    db.payment = { id: "p1" };
    const res = await verify(post("http://x/api/billing/verify", body("0".repeat(64))));
    expect(res.status).toBe(400);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("won't activate someone else's order", async () => {
    db.payment = null;
    const res = await verify(post("http://x/api/billing/verify", body(good)));
    expect(res.status).toBe(404);
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it("activates the buyer's own order and returns the new end", async () => {
    db.payment = { id: "p1" };
    db.rpc.mockReturnValue({ data: { user_id: user.id, ends_at: "2026-12-19T10:00:00Z", activated: true }, error: null });
    const res = await verify(post("http://x/api/billing/verify", body(good)));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, passEndsAt: "2026-12-19T10:00:00Z" });
  });

  it("is for accounts only", async () => {
    auth.current = { ...user, is_anonymous: true };
    const res = await verify(post("http://x/api/billing/verify", body(good)));
    expect(res.status).toBe(401);
  });
});

describe("POST /api/billing/orders", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_1";
    process.env.RAZORPAY_KEY_SECRET = "key_secret_test";
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it("creates the order at the server's price and records it", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "order_9", amount: 29900, currency: "INR", status: "created" }));
    const res = await createOrderRoute(post("http://x/api/billing/orders", { planId: "month" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ orderId: "order_9", amount: 29900, currency: "INR", keyId: "rzp_test_1" });
    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body)).amount).toBe(29900);
    expect(db.inserted[0]).toMatchObject({ user_id: user.id, plan_id: "month", days: 30, amount_paise: 29900, razorpay_order_id: "order_9" });
  });

  it("refuses an unknown plan, or a price from the browser", async () => {
    const res = await createOrderRoute(post("http://x/api/billing/orders", { planId: "lifetime", amount: 100 }));
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers 500 with a setup message when Razorpay rejects the keys", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: { description: "Authentication failed" } }, { status: 401 }));
    const res = await createOrderRoute(post("http://x/api/billing/orders", { planId: "week" }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toMatch(/aren't set up correctly/);
    expect(db.inserted).toHaveLength(0);
  });

  it("answers 503 when the keys aren't set", async () => {
    delete process.env.RAZORPAY_KEY_SECRET;
    const res = await createOrderRoute(post("http://x/api/billing/orders", { planId: "week" }));
    expect(res.status).toBe(503);
  });

  it("is for accounts only", async () => {
    auth.current = { ...user, is_anonymous: true };
    const res = await createOrderRoute(post("http://x/api/billing/orders", { planId: "week" }));
    expect(res.status).toBe(401);
  });
});
