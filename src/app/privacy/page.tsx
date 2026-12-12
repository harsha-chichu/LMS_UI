import type { Metadata } from "next";
import { LegalPage, List, Section } from "@/components/legal/LegalPage";
import { BRAND_NAME, CONTACT_EMAIL } from "@/lib/brand";

export const metadata: Metadata = { title: "privacy policy", alternates: { canonical: "/privacy" } };

const mail = <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:brightness-110">{CONTACT_EMAIL}</a>;

export default function PrivacyPage() {
  return (
    <LegalPage title="privacy policy" updated="12 december 2026">
      <Section title="the short version">
        <p>
          {BRAND_NAME} (beeprep.dev) keeps what it needs to run your practice sessions and show your progress. your answers are
          private to you. we don&apos;t sell your data, show ads or use tracking cookies. questions: {mail}.
        </p>
      </Section>

      <Section title="what we collect">
        <List>
          <li><strong className="text-foreground">account:</strong> your email and name. with google sign-in, the name, email and photo google shares. passwords are handled by our sign-in provider and stored only as a secure hash.</li>
          <li><strong className="text-foreground">free trial:</strong> your first session needs no account. we create an anonymous sign-in for it, with no name or email; signing up turns it into your account, keeping that session.</li>
          <li><strong className="text-foreground">payments:</strong> which pass you bought, the amount, when, and razorpay&apos;s order and payment ids. razorpay handles your card, upi or bank details; we never see them.</li>
          <li><strong className="text-foreground">profile:</strong> a photo if you upload one, and your settings.</li>
          <li><strong className="text-foreground">practice:</strong> the questions you get, your typed answers, transcripts of spoken answers, scores, feedback, suggested answers and reports.</li>
          <li><strong className="text-foreground">voice:</strong> when you answer out loud, the recording is sent for transcription and to score how you said it. recordings are deleted once scoring is done; only the transcript and scores are kept.</li>
          <li><strong className="text-foreground">friends and feedback:</strong> friend requests, and any feedback you send us.</li>
          <li><strong className="text-foreground">technical data:</strong> timestamps, usage counts and error logs, so we can keep the app working and within its limits.</li>
        </List>
      </Section>

      <Section title="how we use it">
        <List>
          <li>to run sessions, score answers and build your reports and progress.</li>
          <li>to show friends your scores and progress, if you add them.</li>
          <li>to send account emails (confirmation, password reset) and, if you leave them on, occasional product emails. you can turn those off in settings.</li>
          <li>to prevent abuse, fix bugs and keep costs in check.</li>
        </List>
      </Section>

      <Section title="what friends see">
        <p>
          friends see your name, photo, the sessions you&apos;ve done (topics, questions and scores) and how many questions
          you&apos;ve solved. they never see your answers, feedback or suggested answers. other signed-in people can find you by name or by your exact email address to send a
          friend request; they don&apos;t see your email.
        </p>
      </Section>

      <Section title="services that process your data">
        <p>we use these providers to run {BRAND_NAME}. each gets only what it needs for its part:</p>
        <List>
          <li><strong className="text-foreground">supabase:</strong> sign-in, database and photo storage (servers in south korea).</li>
          <li><strong className="text-foreground">vercel:</strong> hosts the website.</li>
          <li><strong className="text-foreground">google (gemini):</strong> scores answers and assesses spoken answers.</li>
          <li><strong className="text-foreground">anthropic (claude):</strong> backup scoring and writing new practice questions.</li>
          <li><strong className="text-foreground">deepgram:</strong> live transcription of spoken answers.</li>
          <li><strong className="text-foreground">resend:</strong> sends our emails.</li>
          <li><strong className="text-foreground">razorpay:</strong> takes payments for passes.</li>
          <li><strong className="text-foreground">google:</strong> google sign-in, if you use it.</li>
        </List>
        <p>these providers may process data outside your country.</p>
      </Section>

      <Section title="cookies and browser storage">
        <p>
          we use cookies only to keep you signed in. your browser also stores a few preferences, like your accent colour and
          which celebrations you&apos;ve already seen. no advertising or third-party tracking cookies.
        </p>
      </Section>

      <Section title="keeping and deleting your data">
        <p>
          we keep your data while you have an account. to delete your account and everything tied to it (profile, photo,
          sessions, reports, friends), email {mail} from the address you signed up with. we&apos;ll do it within 30 days. usage
          logs with your account removed may be kept for running the service.
        </p>
        <p>you can also ask us for a copy of your data, or to correct it, at the same address.</p>
      </Section>

      <Section title="security">
        <p>
          data is sent over https, and the database only lets each account read its own data. no system is perfectly secure,
          but we work to protect yours and will tell you if something goes wrong that affects you.
        </p>
      </Section>

      <Section title="children">
        <p>{BRAND_NAME} isn&apos;t meant for children under 13, and we don&apos;t knowingly collect their data.</p>
      </Section>

      <Section title="changes">
        <p>if this policy changes, we&apos;ll update the date above, and tell you in the app or by email for bigger changes.</p>
      </Section>

      <Section title="contact">
        <p>{mail}</p>
      </Section>
    </LegalPage>
  );
}
