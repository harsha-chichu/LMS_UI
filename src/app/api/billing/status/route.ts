import { requireUser } from "@/lib/auth";
import { billingSettings, sessionAccess } from "@/lib/billing/access";
import { razorpayKeys } from "@/lib/billing/razorpay";
import { errorResponse } from "@/lib/sessions/store";

/** Free sessions left, the current pass and the plans on sale. Trial users may ask too. */
export async function GET() {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;
  try {
    const [access, { plans }] = await Promise.all([sessionAccess(auth.user), billingSettings()]);
    return Response.json({
      anonymous: access.anonymous,
      staff: access.staff,
      allowed: access.allowed,
      reason: access.reason,
      freeTotal: access.freeTotal,
      freeLeft: access.freeLeft,
      afterSignup: access.free.after_signup,
      passEndsAt: access.passEndsAt,
      plans,
      payments: Boolean(razorpayKeys()),
    });
  } catch (err) {
    return errorResponse(err, "/api/billing/status");
  }
}
