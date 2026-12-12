"use client";

import useSWR, { mutate } from "swr";
import { currentAccent } from "@/lib/accent";
import { BRAND_NAME } from "@/lib/brand";
import type { PaywallReason, Plan, PlanId } from "@/lib/billing/plans";

/** What /api/billing/status returns. */
export type BillingStatus = {
  anonymous: boolean;
  staff: boolean;
  allowed: boolean;
  reason: PaywallReason | null;
  freeTotal: number | null;
  freeLeft: number | null;
  afterSignup: number;
  passEndsAt: string | null;
  plans: Plan[];
  /** False until Razorpay keys are set on the server. */
  payments: boolean;
};

/** A 402 from starting a session: the free sessions are used up. */
export class PaywallError extends Error {
  constructor(
    message: string,
    public reason: PaywallReason,
  ) {
    super(message);
    this.name = "PaywallError";
  }
}

/** The buyer closed Checkout without paying. Not an error worth showing. */
export class CheckoutClosed extends Error {
  constructor() {
    super("checkout closed");
    this.name = "CheckoutClosed";
  }
}

const BILLING_KEY = "billing:status";

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(body.error ?? `request failed (${res.status})`);
  return body;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const useBillingStatus = () =>
  useSWR(BILLING_KEY, () => call<BillingStatus>("/api/billing/status"), { revalidateOnFocus: false, shouldRetryOnError: false });

/** Refresh free sessions left / pass, e.g. after a session starts. */
export const refreshBilling = () => mutate(BILLING_KEY);

// ---- the paywall dialog ----
// One dialog for the whole app (PaywallHost in the app layout), opened by
// whichever button tried to start a session. SWR's cache holds the state.

export type PaywallState = { reason: PaywallReason; again: () => void };
const PAYWALL_KEY = "billing:paywall";

export const showPaywall = (state: PaywallState | null) => mutate(PAYWALL_KEY, state, false);
export const usePaywall = () => useSWR<PaywallState | null>(PAYWALL_KEY, null).data ?? null;

// ---- Razorpay Checkout ----

type CheckoutResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open(): void; on(event: string, cb: (r: unknown) => void): void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<void> | null = null;

function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      reject(new Error("couldn't load the payment window — check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

type Order = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  plan: Plan;
  prefill: { name: string; email: string };
};

/**
 * Buys a pass: creates the order on the server, opens Razorpay Checkout, then
 * has the server check the payment and add the pass. Resolves with when the
 * pass now ends; rejects with CheckoutClosed if the window is closed unpaid.
 */
export async function buyPass(planId: PlanId): Promise<{ passEndsAt: string | null }> {
  const [order] = await Promise.all([call<Order>("/api/billing/orders", post({ planId })), loadCheckout()]);
  if (!window.Razorpay) throw new Error("couldn't load the payment window — try again.");
  const Razorpay = window.Razorpay;

  const result = await new Promise<{ passEndsAt: string | null }>((resolve, reject) => {
    // A failed attempt stays in Checkout, which shows the reason and lets them try
    // again; remember it in case they give up and close the window.
    let failure: string | null = null;
    const checkout = new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: BRAND_NAME,
      description: `${order.plan.label} pass · unlimited sessions`,
      prefill: order.prefill,
      theme: { color: currentAccent() },
      handler: (response: CheckoutResponse) => {
        call<{ passEndsAt: string | null }>("/api/billing/verify", post(response)).then(resolve, reject);
      },
      modal: {
        // Closed without paying: quietly, unless an attempt failed first, then say why.
        ondismiss: () =>
          reject(
            failure
              ? new Error(`the payment didn't go through: ${failure.replace(/\.$/, "").toLowerCase()}. you weren't charged.`)
              : new CheckoutClosed(),
          ),
        confirm_close: true,
      },
    });
    checkout.on("payment.failed", (r) => {
      const description = (r as { error?: { description?: string } } | null)?.error?.description;
      failure = description?.trim() || "the bank or card declined it";
    });
    checkout.open();
  });
  await refreshBilling();
  return result;
}

/** "12 jan" or "12 jan 2027" when it's not this year. */
export function formatPassEnd(iso: string, now = new Date()) {
  const d = new Date(iso);
  return d
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}),
    })
    .toLowerCase();
}
