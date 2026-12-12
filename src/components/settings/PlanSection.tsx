"use client";

import { useState } from "react";
import useSWR from "swr";
import { PlanCards, usePassPurchase } from "@/components/billing/PlanCards";
import { Section, SectionLabel } from "@/components/common/Layout";
import { formatPassEnd, useBillingStatus } from "@/lib/billing/client";
import { PLAN_LABELS, type PlanId, formatInr } from "@/lib/billing/plans";
import { getSupabase } from "@/lib/supabase/client";

type Payment = { id: string; plan_id: string; amount_paise: number; status: string; created_at: string; paid_at: string | null };

/** Settings → plan: free sessions left or the current pass, buying or adding a pass, and past payments. */
export function PlanSection() {
  const { data: status } = useBillingStatus();
  const [open, setOpen] = useState(false);
  const { data: payments, mutate: mutatePayments } = useSWR("billing:payments", async () => {
    const { data, error: err } = await getSupabase()
      .from("lms_payments")
      .select("id, plan_id, amount_paise, status, created_at, paid_at")
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(20);
    if (err) throw err;
    return (data ?? []) as Payment[];
  });
  const { buy, buying, error, paidUntil } = usePassPurchase(() => {
    setOpen(false);
    void mutatePayments();
  });

  if (!status || status.staff) return null;

  const summary = status.passEndsAt
    ? `unlimited sessions until ${formatPassEnd(status.passEndsAt)}`
    : status.freeLeft
      ? `free · ${status.freeLeft} of ${status.freeTotal} sessions left`
      : "free sessions used";

  return (
    <Section>
      <SectionLabel>plan</SectionLabel>
      <div className="mt-3 flex items-center justify-between gap-4 py-2">
        <span className="text-[16px]">{summary}</span>
        {status.payments && !open && (
          <button type="button" onClick={() => setOpen(true)} className="text-[15px] text-brand hover:brightness-110">
            {status.passEndsAt ? "add time" : "get a pass"}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-4">
          <PlanCards plans={status.plans} onBuy={buy} buying={buying} passEndsAt={status.passEndsAt} />
          <button type="button" onClick={() => setOpen(false)} className="mt-3 text-[14px] text-subtle hover:text-foreground">
            cancel
          </button>
        </div>
      )}
      {paidUntil && (
        <p role="status" className="mt-3 text-[14px] text-brand">
          payment received: unlimited sessions until {formatPassEnd(paidUntil)}.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-[14px] text-brand">
          {error}
        </p>
      )}
      {payments && payments.length > 0 && (
        <div className="mt-4">
          <p className="text-[13px] text-subtle">payments</p>
          <ul className="mt-2 space-y-1.5 text-[14px] text-foreground/80">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-4">
                <span>
                  {PLAN_LABELS[p.plan_id as PlanId] ?? p.plan_id} pass ·{" "}
                  {formatPassEnd(p.paid_at ?? p.created_at)}
                </span>
                <span>{formatInr(p.amount_paise)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
