import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, List, Section } from "@/components/legal/LegalPage";
import { BRAND_NAME, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "terms", alternates: { canonical: "/terms" } };

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:brightness-110">{CONTACT_EMAIL}</a>;

export default function TermsPage() {
  return (
    <LegalPage title="terms of use" updated="13 december 2026">
      <Section title="using beeprep">
        <p>
          by creating an account or using {BRAND_NAME} (beeprep.dev) you agree to these terms and to our{" "}
          <Link href="/privacy" className="text-brand hover:brightness-110">privacy policy</Link>. if you don&apos;t agree,
          please don&apos;t use it.
        </p>
      </Section>

      <Section title="your account">
        <List>
          <li>give a real email address and keep your password to yourself. you&apos;re responsible for what happens on your account.</li>
          <li>one person per account. you need to be at least 13.</li>
        </List>
      </Section>

      <Section title="fair use">
        <p>please don&apos;t:</p>
        <List>
          <li>try to break, overload or get around the app&apos;s limits, or access other people&apos;s data.</li>
          <li>automate sessions or scrape questions, answers or reports.</li>
          <li>submit anything illegal, hateful or meant to harm others, including in your name, photo or feedback.</li>
        </List>
        <p>we may limit, suspend or close accounts that do.</p>
      </Section>

      <Section title="free sessions and passes">
        <List>
          <li>your first session is free without an account, and signing up gives you more free sessions. a session counts once it starts, unless you close it before answering anything.</li>
          <li>after that, a pass gives you unlimited sessions for the period you pick (still within our fair-use limits). a pass is a one-time payment and doesn&apos;t renew. buying another while one is running adds it on after the first ends.</li>
          <li>a pass can be cancelled for a full refund within 7 days of paying if you haven&apos;t started a session on it. the details are in our{" "}
            <Link href="/refunds" className="text-brand hover:brightness-110">cancellation and refund policy</Link>.</li>
          <li>payments are handled by Razorpay; we never see your card or bank details. for any problem with a payment, write to {mail}.</li>
        </List>
      </Section>

      <Section title="ai feedback">
        <p>
          scores, feedback and suggested answers are written by ai. they&apos;re for practice and can be wrong or incomplete.
          they aren&apos;t a prediction of how a real interview will go, and they aren&apos;t professional or career advice.
        </p>
      </Section>

      <Section title="your content">
        <p>
          your answers stay yours. you let us store and process them to run the service, as described in the privacy policy.
          the questions, design and software of {BRAND_NAME} belong to us.
        </p>
      </Section>

      <Section title="the service">
        <p>
          {BRAND_NAME} is provided &quot;as is&quot;. we work to keep it running and your data safe, but we can&apos;t promise
          it will always be available or error-free. we may change, pause or stop features. as far as the law allows, we
          aren&apos;t liable for indirect losses from using it.
        </p>
      </Section>

      <Section title="ending">
        <p>you can stop using {BRAND_NAME} at any time and ask us to delete your account at {mail}.</p>
      </Section>

      <Section title="changes">
        <p>if these terms change, we&apos;ll update the date above. using {BRAND_NAME} after a change means you accept the new terms.</p>
      </Section>

      <Section title="contact">
        <p>{mail}</p>
      </Section>
    </LegalPage>
  );
}
