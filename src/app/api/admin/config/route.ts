import { logAdminAction } from "@/lib/admin/audit";
import { db } from "@/lib/admin/data";
import { adminRoute, body, check } from "@/lib/admin/route";
import { configSchema } from "@/lib/admin/schemas";
import { revalidateTag } from "next/cache";
import { PUBLIC_PLANS_TAG, clearBillingCache } from "@/lib/billing/access";
import { clearLimitCache } from "@/lib/rate-limit";

/** Saves alert thresholds, the daily AI budget, rate limits, plan prices or free-session counts. */
export const POST = adminRoute(async ({ admin, request }) => {
  const { key, value } = await body(request, configSchema);
  check(
    await db()
      .from("lms_app_settings")
      .upsert({ key, value, updated_by: admin.id, updated_at: new Date().toISOString() }),
  );
  if (key === "rate_limits") clearLimitCache();
  if (key === "plans" || key === "free_sessions") {
    clearBillingCache();
    revalidateTag(PUBLIC_PLANS_TAG, "max");
  }
  await logAdminAction(admin.id, "setting.update", { type: "setting", id: key }, value);
});
