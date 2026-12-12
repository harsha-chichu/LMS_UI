import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { DIFFICULTIES } from "@/lib/constants";
import type { PublicQuestion } from "@/lib/questions/catalog";
import type { Domain } from "@/types";

/** Tag on the public question pages' data; revalidate it to refresh them sooner than daily. */
export const PUBLIC_QUESTIONS_TAG = "public-questions";

/**
 * A domain's questions for the public pages: active questions people wrote or
 * reviewed (source "seed", which admin-added ones are too), never ones Claude
 * generated mid-session. Easy first, then in the order they were added.
 * Cached for a day, so retiring a question in /admin drops it within a day.
 */
export async function publicQuestions(domain: Domain): Promise<PublicQuestion[]> {
  "use cache";
  cacheLife("days");
  cacheTag(PUBLIC_QUESTIONS_TAG);

  // A local build without the service key gets empty pages instead of failing.
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.SUPABASE_SECRET_KEY) return [];

  const { data, error } = await getSupabaseAdmin()
    .from("lms_questions")
    .select("text, difficulty, topics")
    .eq("domain", domain)
    .eq("status", "active")
    .eq("source", "seed")
    .order("created_at")
    .limit(2000);
  if (error) throw error;

  const rank = (q: PublicQuestion) => DIFFICULTIES.indexOf(q.difficulty);
  return (data as PublicQuestion[]).toSorted((a, b) => rank(a) - rank(b));
}
