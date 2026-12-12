"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckoutClosed, buyPass, formatPassEnd } from "@/lib/billing/client";
import { type Plan, type PlanId, formatInr } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

/** Buying a pass from any screen: which plan is being bought, the error, and when it now ends. */
export function usePassPurchase(onPaid?: (passEndsAt: string | null) => void) {
  const [buying, setBuying] = useState<PlanId | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paidUntil, setPaidUntil] = useState<string | null>(null);

  async function buy(planId: PlanId) {
    setBuying(planId);
    setError(null);
    try {
      const { passEndsAt } = await buyPass(planId);
      setPaidUntil(passEndsAt);
      onPaid?.(passEndsAt);
    } catch (err) {
      if (!(err instanceof CheckoutClosed)) setError(err instanceof Error ? err.message : "the payment didn't go through — try again.");
    } finally {
      setBuying(null);
    }
  }

  return { buy, buying, error, paidUntil };
}

/** The best price per day, so that plan can be marked. */
function bestValue(plans: Plan[]) {
  return plans.length > 1 ? [...plans].sort((a, b) => a.pricePaise / a.days - b.pricePaise / b.days)[0].id : null;
}

/**
 * The two passes side by side. `onBuy` is left out on the public plans page
 * for signed-out visitors (they get `action` links instead).
 */
export function PlanCards({
  plans,
  onBuy,
  buying,
  disabled,
  passEndsAt,
  action,
}: {
  plans: Plan[];
  onBuy?: (id: PlanId) => void;
  buying?: PlanId | null;
  disabled?: boolean;
  /** An active pass: buying again adds to it. */
  passEndsAt?: string | null;
  action?: (plan: Plan) => React.ReactNode;
}) {
  const best = bestValue(plans);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {plans.map((plan) => (
        <div
          key={plan.id}
          className={cn(
            "relative flex flex-col rounded-2xl border p-5",
            plan.id === best ? "border-brand/60 bg-brand/[0.06]" : "border-line bg-foreground/[0.03]",
          )}
        >
          {plan.id === best && (
            <span className="absolute top-4 right-4 rounded-full bg-brand/15 px-2.5 py-0.5 text-[12px] text-brand">best value</span>
          )}
          <p className="text-[15px] text-foreground/80">{plan.label}</p>
          <p className="mt-1 text-[30px] font-semibold tracking-tight">{formatInr(plan.pricePaise)}</p>
          <p className="mt-1 text-[14px] text-subtle">
            unlimited sessions for {plan.days} days · about {formatInr(Math.round(plan.pricePaise / plan.days / 100) * 100)} a day
          </p>
          <div className="mt-5 flex-1" />
          {onBuy ? (
            <button
              type="button"
              onClick={() => onBuy(plan.id)}
              disabled={disabled || buying != null}
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-full px-5 text-[15px] font-medium transition hover:brightness-110 disabled:opacity-50",
                plan.id === best ? "bg-brand text-primary-foreground" : "border border-foreground/20 hover:bg-foreground/5",
              )}
            >
              {buying === plan.id ? "opening payment…" : passEndsAt ? `add ${plan.label}` : `get ${plan.label}`}
            </button>
          ) : (
            action?.(plan)
          )}
        </div>
      ))}
      {passEndsAt && (
        <p className="text-[13px] text-subtle sm:col-span-2">
          you have unlimited sessions until {formatPassEnd(passEndsAt)}. a new pass starts when that one ends.
        </p>
      )}
      <p className="text-[13px] text-subtle sm:col-span-2">
        one-time payment through razorpay (upi, cards, netbanking). nothing renews on its own. refundable within 7 days
        if unused —{" "}
        <Link href="/refunds" className="text-brand hover:brightness-110">
          refund policy
        </Link>
      </p>
    </div>
  );
}
