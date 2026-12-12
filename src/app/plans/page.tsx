import type { Metadata } from "next";
import { PlansActions } from "@/components/billing/PlansActions";
import { H2, QuestionsShell, SECTION } from "@/components/questions/parts";
import { formatInr } from "@/lib/billing/plans";
import { publicPlans } from "@/lib/billing/public";

export const metadata: Metadata = {
  title: "plans",
  description: "your first interview practice session is free, with no account. sign up for more free sessions, then a 1-week or 1-month pass for unlimited practice.",
  alternates: { canonical: "/plans" },
};

export default async function PlansPage() {
  const { plans, free } = await publicPlans();
  const cheapest = Math.min(...plans.map((p) => p.pricePaise));

  return (
    <QuestionsShell crumbs={[{ name: "plans", href: "/plans" }]}>
      <div className="mt-5">
        <h1 className="text-[32px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance md:text-[46px]">
          start free. pay only when you&apos;re hooked.
        </h1>
        <p className="mt-4 max-w-[640px] text-[15px] leading-relaxed text-foreground/70 md:text-[17px]">
          {free.anonymous > 0 && `your first ${free.anonymous === 1 ? "session is" : `${free.anonymous} sessions are`} free, with no account. `}
          {free.after_signup > 0 && `sign up and you get ${free.after_signup} more. `}
          after that, passes start at {formatInr(cheapest)}.
        </p>
      </div>

      <section className={SECTION}>
        <h2 className={H2}>free</h2>
        <ul className="mt-4 space-y-2 text-[15px] text-foreground/80">
          {free.anonymous > 0 && <li>· {free.anonymous} session without an account</li>}
          {free.after_signup > 0 && <li>· {free.after_signup} more once you sign up</li>}
          <li>· every feature: voice answers, follow-ups, the full report and suggested answers</li>
        </ul>
      </section>

      <section className={SECTION}>
        <h2 className={H2}>passes</h2>
        <p className="mt-2 mb-6 text-[15px] text-foreground/70">unlimited sessions for a week or a month. one payment, no subscription.</p>
        <PlansActions plans={plans} />
      </section>
    </QuestionsShell>
  );
}
