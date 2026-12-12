"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { PlanCards, usePassPurchase } from "@/components/billing/PlanCards";
import { PillLink } from "@/components/common/PillButton";
import { formatPassEnd, showPaywall, useBillingStatus, usePaywall } from "@/lib/billing/client";
import type { PaywallReason } from "@/lib/billing/plans";

/**
 * Shown when starting a session hits the paywall (a 402 from /api/sessions):
 * after the free trial, sign up for more free sessions; after those, buy a pass.
 * Once paid, `onPaid` runs (useStartSession's `again`, so the session they
 * asked for starts).
 */
export function PaywallDialog({
  reason,
  onClose,
  onPaid,
}: {
  reason: PaywallReason;
  onClose: () => void;
  onPaid: () => void;
}) {
  const path = usePathname();
  const { data: status } = useBillingStatus();
  const { buy, buying, error, paidUntil } = usePassPurchase(() => {
    onClose();
    onPaid();
  });
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !buying) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, buying]);

  const more = status?.afterSignup ?? 5;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={() => !buying && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="paywall-title"
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-[560px] overflow-y-auto rounded-t-[20px] border border-line bg-surface-2 p-6 pb-[max(24px,env(safe-area-inset-bottom))] shadow-xl sm:rounded-[20px]"
      >
        <button
          ref={closeButton}
          type="button"
          onClick={onClose}
          disabled={buying != null}
          aria-label="close"
          className="absolute top-4 right-4 rounded-full p-1 text-subtle hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>

        {reason === "trial_used" ? (
          <>
            <h2 id="paywall-title" className="pr-8 text-[22px] font-semibold tracking-tight">
              that was your free session
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">
              {more > 0 ? `sign up to get ${more} more, free.` : "sign up to keep practising."} your session and its report come with
              you.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <PillLink href={`/signup?${new URLSearchParams({ next: path || "/setup" })}`} arrow className="h-12 px-6">
                sign up free
              </PillLink>
              <button type="button" onClick={onClose} className="h-12 px-4 text-[15px] text-subtle hover:text-foreground">
                not now
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="paywall-title" className="pr-8 text-[22px] font-semibold tracking-tight">
              you&apos;ve used your free sessions
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-foreground/80">
              pick a pass to keep practising. your history, reports and progress are all still here.
            </p>
            <div className="mt-6">
              {!status ? (
                <div className="h-48" />
              ) : status.payments ? (
                <PlanCards plans={status.plans} onBuy={buy} buying={buying} passEndsAt={status.passEndsAt} />
              ) : (
                <p className="text-[15px] text-subtle">payments aren&apos;t open yet. check back soon.</p>
              )}
            </div>
            {paidUntil && (
              <p role="status" className="mt-4 text-[14px] text-brand">
                you&apos;re set: unlimited sessions until {formatPassEnd(paidUntil)}.
              </p>
            )}
            {error && (
              <p role="alert" className="mt-4 text-[14px] text-brand">
                {error}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The app-wide paywall: shown when useStartSession hits it. In the app layout. */
export function PaywallHost() {
  const paywall = usePaywall();
  const path = usePathname();
  // Leaving the page (e.g. to sign up) closes it, so it doesn't greet them on the way back.
  useEffect(() => () => void showPaywall(null), [path]);
  if (!paywall) return null;
  return <PaywallDialog reason={paywall.reason} onClose={() => void showPaywall(null)} onPaid={paywall.again} />;
}
