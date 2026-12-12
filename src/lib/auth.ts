import "server-only";
import type { User } from "@supabase/supabase-js";
import { createSupabaseServer, type SupabaseServer } from "@/lib/supabase/server";

type Authed = { ok: true; user: User; supabase: SupabaseServer };
type Unauthed = { ok: false; response: Response };

/** A free-trial user: signed in anonymously, no account yet (migration 0020). */
export function isAnonymous(user: Pick<User, "is_anonymous"> | null | undefined) {
  return user?.is_anonymous === true;
}

/** Route-handler guard: the verified user plus an RLS-scoped client, or a 401. Trial users pass. */
export async function requireUser(): Promise<Authed | Unauthed> {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { ok: false, response: Response.json({ error: "sign in required" }, { status: 401 }) };
  }
  return { ok: true, user: data.user, supabase };
}

/** Like requireUser, but trial users get a 401 too: for features that need an account. */
export async function requireMember(): Promise<Authed | Unauthed> {
  const auth = await requireUser();
  if (auth.ok && isAnonymous(auth.user)) {
    return { ok: false, response: Response.json({ error: "sign up to use this" }, { status: 401 }) };
  }
  return auth;
}
