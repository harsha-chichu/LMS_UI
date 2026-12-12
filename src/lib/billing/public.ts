import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { PUBLIC_PLANS_TAG } from "@/lib/billing/access";
import { DEFAULT_FREE_SESSIONS, parseFreeSessions, parsePlans } from "@/lib/billing/plans";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

/** Plans and free sessions for the public /plans page, cached until an admin changes them. */
export async function publicPlans() {
  "use cache";
  cacheLife("hours");
  cacheTag(PUBLIC_PLANS_TAG);

  // A local build without the service key shows the defaults instead of failing.
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.SUPABASE_SECRET_KEY) {
    return { plans: parsePlans(null), free: DEFAULT_FREE_SESSIONS };
  }
  const { data } = await getSupabaseAdmin().from("lms_app_settings").select("key, value").in("key", ["plans", "free_sessions"]);
  const get = (key: string) => data?.find((r) => r.key === key)?.value;
  return { plans: parsePlans(get("plans")), free: parseFreeSessions(get("free_sessions")) };
}
