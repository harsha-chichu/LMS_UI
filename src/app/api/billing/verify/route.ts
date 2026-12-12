import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { verifyPaymentSignature } from "@/lib/billing/razorpay";
import { errorResponse } from "@/lib/sessions/store";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().min(1).max(200),
});

/**
 * Checkout's success handler posts here. The signature proves Razorpay
 * approved this payment for this order; then the pass is added. The webhook
 * does the same, so a closed tab still gets its pass, and only one of them adds it.
 */
export async function POST(request: Request) {
  const auth = await requireMember();
  if (!auth.ok) return auth.response;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid request" }, { status: 400 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;

  if (!verifyPaymentSignature(orderId, paymentId, signature)) {
    return Response.json({ error: "we couldn't confirm that payment. if money left your account, it'll show up within a few minutes or be refunded." }, { status: 400 });
  }

  try {
    const db = getSupabaseAdmin();
    const { data: payment, error } = await db
      .from("lms_payments")
      .select("id")
      .eq("razorpay_order_id", orderId)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (error) throw error;
    if (!payment) return Response.json({ error: "payment not found" }, { status: 404 });

    const { data, error: activateError } = await db
      .rpc("lms_activate_pass", { p_order_id: orderId, p_payment_id: paymentId })
      .maybeSingle();
    if (activateError) throw activateError;
    const row = data as { ends_at: string | null } | null;
    return Response.json({ ok: true, passEndsAt: row?.ends_at ?? null });
  } catch (err) {
    return errorResponse(err, "/api/billing/verify");
  }
}
