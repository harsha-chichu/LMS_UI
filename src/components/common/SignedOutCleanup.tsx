"use client";

import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { useEffect } from "react";
import { clearSeen } from "@/lib/milestone-seen";
import { getSupabase } from "@/lib/supabase/client";

/**
 * Clears what this browser kept about an account once no one is signed in:
 * on any sign-out (this tab, another tab, or Supabase ending an expired
 * session) and on page load with no session (e.g. the login expired while the
 * browser was closed). signOut() in lib/data.ts also clears it directly.
 */
export function SignedOutCleanup() {
  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((event: AuthChangeEvent, session: Session | null) => {
      if (event === "SIGNED_OUT" || (event === "INITIAL_SESSION" && !session)) clearSeen();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return null;
}
