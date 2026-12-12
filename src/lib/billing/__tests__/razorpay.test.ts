import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyPaymentSignature, verifyWebhookSignature } from "@/lib/billing/razorpay";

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
