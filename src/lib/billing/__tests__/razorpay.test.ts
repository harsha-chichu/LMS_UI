import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RazorpayError, createOrder, verifyPaymentSignature, verifyWebhookSignature } from "@/lib/billing/razorpay";

const SECRET = "test_key_secret";
const sign = (payload: string, secret = SECRET) => createHmac("sha256", secret).update(payload).digest("hex");

describe("checkout signature", () => {
  it("accepts Razorpay's signature of order_id|payment_id", () => {
    expect(verifyPaymentSignature("order_1", "pay_1", sign("order_1|pay_1"), SECRET)).toBe(true);
  });

  it("rejects a signature for another payment, a tampered one, the wrong length or none", () => {
    expect(verifyPaymentSignature("order_1", "pay_2", sign("order_1|pay_1"), SECRET)).toBe(false);
    const good = sign("order_1|pay_1");
    const tampered = (good[0] === "a" ? "b" : "a") + good.slice(1);
    expect(verifyPaymentSignature("order_1", "pay_1", tampered, SECRET)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", good.slice(0, 10), SECRET)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", "", SECRET)).toBe(false);
    expect(verifyPaymentSignature("order_1", "pay_1", null, SECRET)).toBe(false);
  });

  it("rejects everything when the secret isn't set", () => {
    expect(verifyPaymentSignature("order_1", "pay_1", sign("order_1|pay_1", ""), "")).toBe(false);
  });
});

describe("webhook signature", () => {
  const body = JSON.stringify({ event: "payment.captured", payload: {} });

  it("accepts an HMAC of the exact raw body", () => {
    expect(verifyWebhookSignature(body, sign(body, "wh"), "wh")).toBe(true);
  });

  it("rejects a changed body or another secret", () => {
    expect(verifyWebhookSignature(`${body} `, sign(body, "wh"), "wh")).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, "other"), "wh")).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, "wh"), undefined)).toBe(false);
  });
});

describe("createOrder", () => {
  const order = { amountPaise: 9900, receipt: "bp_test", notes: { plan_id: "week" } };
  const fetchMock = vi.fn();

  beforeEach(() => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_abc";
    process.env.RAZORPAY_KEY_SECRET = "secret_xyz";
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
    delete process.env.RAZORPAY_KEY_ID;
    delete process.env.RAZORPAY_KEY_SECRET;
  });

  it("posts amount, INR and receipt with basic auth, and returns the order with the key id", async () => {
    fetchMock.mockResolvedValue(Response.json({ id: "order_1", amount: 9900, currency: "INR", status: "created" }));
    await expect(createOrder(order)).resolves.toEqual({ id: "order_1", amount: 9900, currency: "INR", status: "created", keyId: "rzp_test_abc" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.razorpay.com/v1/orders");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from("rzp_test_abc:secret_xyz").toString("base64")}`);
    expect(JSON.parse(String(init.body))).toEqual({ amount: 9900, currency: "INR", receipt: "bp_test", notes: { plan_id: "week" } });
  });

  it("refuses less than ₹1 (or a fraction of a paisa) before calling Razorpay", async () => {
    await expect(createOrder({ ...order, amountPaise: 99 })).rejects.toThrow(/at least 100/);
    await expect(createOrder({ ...order, amountPaise: 150.5 })).rejects.toThrow(/whole number/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports rejected keys as status 401", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: { description: "Authentication failed" } }, { status: 401 }));
    await expect(createOrder(order)).rejects.toMatchObject({ name: "RazorpayError", status: 401 });
  });

  it("reports other Razorpay errors with their status, and an unreachable API as 0", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ error: { description: "bad amount" } }, { status: 400 }));
    await expect(createOrder(order)).rejects.toMatchObject({ status: 400, message: expect.stringContaining("bad amount") });
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
    await expect(createOrder(order)).rejects.toMatchObject({ status: 0 });
  });

  it("says when the keys aren't set, without calling Razorpay", async () => {
    delete process.env.RAZORPAY_KEY_SECRET;
    const err = await createOrder(order).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RazorpayError);
    expect((err as RazorpayError).status).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
