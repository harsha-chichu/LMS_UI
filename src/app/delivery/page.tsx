import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/LegalPage";
import { BRAND_NAME, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = {
  title: "delivery policy",
  description: "beeprep passes are digital and added to your account as soon as you pay.",
  alternates: { canonical: "/delivery" },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:brightness-110">{CONTACT_EMAIL}</a>;
const link = "text-brand hover:brightness-110";

export default function DeliveryPage() {
  return (
    <LegalPage title="delivery policy" updated="13 december 2026">
      <Section title="nothing is shipped">
        <p>
          {BRAND_NAME} is an online interview-practice service. passes are digital: there are no physical goods and nothing
          is shipped.
        </p>
      </Section>

      <Section title="when you get your pass">
        <List>
          <li>a pass is added to your account as soon as the payment succeeds, usually within a few seconds.</li>
          <li>you can see when it ends in settings, under your plan.</li>
          <li>if it hasn&apos;t appeared within an hour of paying, email {mail}. we&apos;ll add it or refund the payment.</li>
        </List>
      </Section>

      <Section title="where it's available">
        <p>
          the service works in any modern browser, wherever beeprep.dev can be reached. prices are in indian rupees (inr)
          and payments are handled by razorpay.
        </p>
      </Section>

      <Section title="cancellations and refunds">
        <p>
          see our <Link href="/refunds" className={link}>cancellation and refund policy</Link>.
        </p>
      </Section>
    </LegalPage>
  );
}
