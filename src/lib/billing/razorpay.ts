import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay Orders + Standard Checkout. Only one API call is needed (create an
 * order), so it's a plain fetch rather than the SDK. The key id is public (the
 * browser's checkout needs it); the key secret and webhook secret never leave
 * the server.
 */

const API = "https://api.razorpay.com/v1";

export function razorpayKeys() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  return keyId && keySecret ? { keyId, keySecret } : null;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

/** Creates an order for `amountPaise`. Throws with Razorpay's message on failure. */
export async function createOrder(args: {
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder & { keyId: string }> {
  const keys = razorpayKeys();
  if (!keys) throw new Error("payments aren't set up yet (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET)");
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${keys.keyId}:${keys.keySecret}`).toString("base64")}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ amount: args.amountPaise, currency: "INR", receipt: args.receipt, notes: args.notes }),
    signal: AbortSignal.timeout(15_000),
  });
  const body = (await res.json().catch(() => ({}))) as Partial<RazorpayOrder> & { error?: { description?: string } };
  if (!res.ok || !body.id) {
    throw new Error(`razorpay order failed (${res.status}): ${body.error?.description ?? "no details"}`);
  }
  return { id: body.id, amount: body.amount ?? args.amountPaise, currency: body.currency ?? "INR", status: body.status ?? "created", keyId: keys.keyId };
}

function hmacHex(secret: string, payload: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

/** Constant-time comparison of two hex signatures. */
function sameSignature(expected: string, given: string | null | undefined) {
  if (!given) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(given.trim(), "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The signature Checkout returns: HMAC-SHA256 of `order_id|payment_id` with the key secret. */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string | null | undefined,
  secret = razorpayKeys()?.keySecret,
) {
  if (!secret || !orderId || !paymentId) return false;
  return sameSignature(hmacHex(secret, `${orderId}|${paymentId}`), signature);
}

/** A webhook's `x-razorpay-signature`: HMAC-SHA256 of the raw body with the webhook secret. */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null | undefined,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim(),
) {
  if (!secret) return false;
  return sameSignature(hmacHex(secret, rawBody), signature);
}
