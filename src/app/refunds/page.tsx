import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/LegalPage";
import { BRAND_NAME, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = {
  title: "cancellation and refund policy",
  description: "when a beeprep pass can be cancelled and refunded, and how long a refund takes.",
  alternates: { canonical: "/refunds" },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:brightness-110">{CONTACT_EMAIL}</a>;
const link = "text-brand hover:brightness-110";

export default function RefundsPage() {
  return (
    <LegalPage title="cancellation and refund policy" updated="13 december 2026">
      <Section title="passes">
        <p>
          {BRAND_NAME} passes give unlimited practice sessions for a week or a month. each is a one-time payment: nothing
          renews, so there&apos;s no subscription to cancel and you&apos;re never charged again unless you buy another pass.
        </p>
      </Section>

      <Section title="cancelling a pass">
        <List>
          <li>you can cancel a pass and get a full refund within 7 days of paying, as long as you haven&apos;t started a session on it.</li>
          <li>a pass that&apos;s waiting to start after your current one counts as unused until it starts.</li>
          <li>after 7 days, or once you&apos;ve started a session on it, a pass can&apos;t be refunded. it stays active until its end date.</li>
        </List>
      </Section>

      <Section title="payment problems">
        <p>these are always refunded in full, whenever you tell us:</p>
        <List>
          <li>you were charged twice for the same pass.</li>
          <li>you were charged but the pass didn&apos;t appear on your account (or we can add the pass instead, if you prefer).</li>
          <li>the payment failed but money left your account. razorpay usually returns this by itself; if it hasn&apos;t within 7 working days, write to us.</li>
        </List>
      </Section>

      <Section title="how to ask">
        <p>
          email {mail} from the email address on your account, with the date of the payment and its razorpay payment id
          (it&apos;s in the receipt razorpay emails you). we reply within 2 working days.
        </p>
      </Section>

      <Section title="when the money arrives">
        <p>
          refunds go back to the card, upi account or bank account you paid with, through razorpay. it usually takes 5–7
          working days after we approve the refund, depending on your bank. once a pass is refunded it ends right away.
        </p>
      </Section>

      <Section title="free sessions and fair use">
        <p>
          free sessions cost nothing, so there&apos;s nothing to refund. we may end a pass early without a refund if an account
          breaks the fair-use rules in our <Link href="/terms" className={link}>terms</Link>.
        </p>
      </Section>

      <Section title="contact">
        <p>{mail}</p>
      </Section>
    </LegalPage>
  );
}
