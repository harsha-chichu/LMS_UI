import { logAdminAction } from "@/lib/admin/audit";
import { db } from "@/lib/admin/data";
import { AdminError, adminRoute, body, check, idParam } from "@/lib/admin/route";
import { grantPassSchema } from "@/lib/admin/schemas";

type Ctx = RouteContext<"/api/admin/users/[id]/pass">;

/** Gives a user unlimited sessions for some days (support cases), added after any pass they already have. */
export const POST = adminRoute<Ctx>(async ({ admin, request, ctx }) => {
  const id = await idParam(ctx);
  const { days, note } = await body(request, grantPassSchema);
  const { data: profile } = await db().from("lms_profiles").select("id").eq("id", id).maybeSingle();
  if (!profile) throw new AdminError("not found", 404);
  const endsAt = check(
    await db().rpc("lms_add_pass", {
      p_user: id,
      p_plan: "grant",
      p_days: days,
      p_payment: null,
      p_granted_by: admin.id,
      p_note: note || null,
    }),
  ) as string;
  await logAdminAction(admin.id, "user.pass_granted", { type: "user", id }, { days, note: note || null, ends_at: endsAt });
  return { ok: true, endsAt };
});

/** Ends the user's passes now (e.g. after a refund in Razorpay). */
export const DELETE = adminRoute<Ctx>(async ({ admin, ctx }) => {
  const id = await idParam(ctx);
  const now = new Date().toISOString();
  // Passes that haven't started yet go entirely; the running one ends now.
  check(await db().from("lms_passes").delete().eq("user_id", id).gt("starts_at", now));
  check(await db().from("lms_passes").update({ ends_at: now }).eq("user_id", id).lte("starts_at", now).gt("ends_at", now));
  await logAdminAction(admin.id, "user.pass_ended", { type: "user", id }, {});
});
