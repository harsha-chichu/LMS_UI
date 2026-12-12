import { z } from "zod";
import { requireMember } from "@/lib/auth";
import { billingSettings } from "@/lib/billing/access";
import { PLAN_IDS } from "@/lib/billing/plans";
import { createOrder } from "@/lib/billing/razorpay";
import { errorResponse } from "@/lib/sessions/store";
import { limitFor, rateLimited, takeRateLimit } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const schema = z.object({ planId: z.enum(PLAN_IDS) });

/**
 * Starts a purchase: creates a Razorpay order for the plan at the server's
 * price (never the browser's) and records it, then the browser opens Checkout.
 * Accounts only; a trial user is asked to sign up first.
 */
export async function POST(request: Request) {
  const auth = await requireMember();
  if (!auth.ok) return auth.response;
  const { user } = auth;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "pick a plan" }, { status: 400 });

  try {
    if (!(await takeRateLimit(user.id, "checkout"))) {
      return rateLimited(`that's ${await limitFor(user.id, "checkout")} checkouts this hour — wait a little and try again.`);
    }
    const { plans } = await billingSettings();
    const plan = plans.find((p) => p.id === parsed.data.planId)!;
    const order = await createOrder({
      amountPaise: plan.pricePaise,
      // Razorpay allows up to 40 characters.
      receipt: `bp_${Date.now().toString(36)}_${user.id.slice(0, 8)}`,
      notes: { user_id: user.id, plan_id: plan.id, days: String(plan.days) },
    });

    const db = getSupabaseAdmin();
    const { error } = await db.from("lms_payments").insert({
      user_id: user.id,
      plan_id: plan.id,
      days: plan.days,
      amount_paise: order.amount,
      currency: order.currency,
      razorpay_order_id: order.id,
    });
    if (error) throw error;

    const { data: profile } = await db.from("lms_profiles").select("name").eq("id", user.id).maybeSingle();
    return Response.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: order.keyId,
      plan,
      prefill: { name: (profile?.name as string | undefined) ?? "", email: user.email ?? "" },
    });
  } catch (err) {
    return errorResponse(err, "/api/billing/orders");
  }
}
