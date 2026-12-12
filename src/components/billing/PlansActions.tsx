"use client";

import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStartTrial } from "@/components/auth/TryFree";
import { PlanCards, usePassPurchase } from "@/components/billing/PlanCards";
import { PillLink } from "@/components/common/PillButton";
import { formatPassEnd, useBillingStatus } from "@/lib/billing/client";
import type { Plan } from "@/lib/billing/plans";
import { getSupabase } from "@/lib/supabase/client";

type Who = "loading" | "signed_out" | "trial" | "member";

/**
 * The plan cards on /plans. An account can buy right here; anyone else is
 * pointed at the free trial or sign-up first (a pass belongs to an account).
 */
export function PlansActions({ plans }: { plans: Plan[] }) {
  const [who, setWho] = useState<Who>("loading");
  useEffect(() => {
    const auth = getSupabase().auth;
    const read = (s: Session | null) => setWho(!s ? "signed_out" : s.user.is_anonymous ? "trial" : "member");
    void auth.getSession().then((r: { data: { session: Session | null } }) => read(r.data.session));
    const { data } = auth.onAuthStateChange((_e: AuthChangeEvent, s: Session | null) => read(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (who === "member") return <MemberPlans fallback={plans} />;

  return (
    <PlanCards
      plans={plans}
      action={() =>
        who === "trial" ? (
          <PillLink href="/signup?next=/plans" className="h-11 px-5 text-[15px]">
            sign up to buy
          </PillLink>
        ) : (
          <TryFirst />
        )
      }
    />
  );
}

function TryFirst() {
  const { startTrial, pending } = useStartTrial();
  return (
    <button
      type="button"
      onClick={startTrial}
      disabled={pending}
      className="inline-flex h-11 items-center justify-center rounded-full border border-foreground/20 px-5 text-[15px] font-medium hover:bg-foreground/5 disabled:opacity-50"
    >
      {pending ? "starting…" : "try a free session first"}
    </button>
  );
}

function MemberPlans({ fallback }: { fallback: Plan[] }) {
  const { data: status } = useBillingStatus();
  const { buy, buying, error, paidUntil } = usePassPurchase();
  const plans = status?.plans ?? fallback;
  return (
    <>
      <PlanCards plans={plans} onBuy={buy} buying={buying} disabled={status ? !status.payments : true} passEndsAt={status?.passEndsAt} />
      {status && !status.payments && <p className="mt-4 text-[14px] text-subtle">payments aren&apos;t open yet. check back soon.</p>}
      {paidUntil && (
        <p role="status" className="mt-4 text-[14px] text-brand">
          you&apos;re set: unlimited sessions until {formatPassEnd(paidUntil)}.{" "}
          <Link href="/setup" className="underline underline-offset-2">
            start a session
          </Link>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-[14px] text-brand">
          {error}
        </p>
      )}
    </>
  );
}
