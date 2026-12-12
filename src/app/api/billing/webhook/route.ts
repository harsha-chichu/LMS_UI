import { logServerError } from "@/lib/admin/errors";
import { verifyWebhookSignature } from "@/lib/billing/razorpay";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type PaymentEntity = { id?: string; order_id?: string; status?: string; error_description?: string | null };
type WebhookEvent = {
  event?: string;
  payload?: { payment?: { entity?: PaymentEntity }; order?: { entity?: { id?: string } } };
};

/**
 * Razorpay webhook (Dashboard → Webhooks): payment.captured, order.paid and
 * payment.failed. Adds the pass when the buyer closed the tab before Checkout
 * reported back; lms_activate_pass ignores repeats. No user session here: the
 * signature over the raw body is the only check, so it's verified first.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get("x-razorpay-signature"))) {
    return Response.json({ error: "bad signature" }, { status: 400 });
  }

  let event: WebhookEvent;
  try {
    event = JSON.parse(raw) as WebhookEvent;
  } catch {
    return Response.json({ error: "bad body" }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  const orderId = payment?.order_id ?? event.payload?.order?.entity?.id;
  const paymentId = payment?.id;
  // Anything else (or a payment without an order) isn't ours to handle; say ok so Razorpay doesn't retry.
  if (!orderId || !paymentId) return Response.json({ ok: true });

  try {
    const db = getSupabaseAdmin();
    if (event.event === "payment.captured" || event.event === "order.paid") {
      const { error } = await db.rpc("lms_activate_pass", { p_order_id: orderId, p_payment_id: paymentId });
      if (error) throw error;
    } else if (event.event === "payment.failed") {
      const { error } = await db.rpc("lms_payment_failed", {
        p_order_id: orderId,
        p_payment_id: paymentId,
        p_error: payment?.error_description ?? "payment failed",
      });
      if (error) throw error;
    }
    return Response.json({ ok: true });
  } catch (err) {
    console.error("[billing] webhook failed:", err);
    logServerError("billing-webhook", err, { route: "/api/billing/webhook" });
    // A 5xx makes Razorpay retry later.
    return Response.json({ error: "try again" }, { status: 500 });
  }
}
