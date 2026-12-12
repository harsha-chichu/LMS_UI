import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/LegalPage";
import { BRAND_NAME, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = {
  title: "contact us",
  description: "how to reach beeprep about your account, a payment or a refund.",
  alternates: { canonical: "/contact" },
};

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:brightness-110">{CONTACT_EMAIL}</a>;
const link = "text-brand hover:brightness-110";

export default function ContactPage() {
  return (
    <LegalPage title="contact us" updated="13 december 2026">
      <Section title="email">
        <p>{mail}</p>
        <p>we reply within 2 working days. write to us about:</p>
        <List>
          <li>a payment, a pass that didn&apos;t appear, or a refund</li>
          <li>a problem with a session or your report</li>
          <li>deleting your account or your data</li>
          <li>anything else about {BRAND_NAME}</li>
        </List>
        <p>for anything about your account, write from the email address you signed up with so we can find it.</p>
      </Section>

      <Section title="policies">
        <List>
          <li><Link href="/refunds" className={link}>cancellation and refund policy</Link></li>
          <li><Link href="/delivery" className={link}>delivery policy</Link></li>
          <li><Link href="/terms" className={link}>terms of use</Link></li>
          <li><Link href="/privacy" className={link}>privacy policy</Link></li>
          <li><Link href="/plans" className={link}>plans and prices</Link></li>
        </List>
      </Section>
    </LegalPage>
  );
}
