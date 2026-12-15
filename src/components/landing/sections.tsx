import Link from "next/link";
import { ArrowRight, AudioLines, Droplet, Hexagon, Mic, Route, X } from "lucide-react";
import { HexMark, Logo } from "@/components/brand/Logo";
import { BeeArrival } from "@/components/brand/BeeArrival";
import { Faq } from "@/components/landing/Faq";
import { FeedbackPreview } from "@/components/landing/FeedbackPreview";
import { LiveDemo } from "@/components/landing/LiveDemo";
import { NavActions } from "@/components/landing/NavActions";
import { Reveal } from "@/components/landing/Reveal";
import { TryFreeCta } from "@/components/landing/TryFreeCta";
import { TAGLINE } from "@/lib/brand";
import { DEFAULT_TRIAL_SESSIONS } from "@/lib/trial/rules";
import { DOMAINS, TOPICS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const EYEBROW = "text-[13px] text-brand md:text-[14px]";
const H2 = "mt-3 text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance md:text-[38px]";
const SECTION = "border-t border-line py-12 md:py-20";
const GRID_GAP = "mt-8 md:mt-12";
const LEAD = "mt-4 text-[15px] leading-relaxed text-foreground/70 md:text-[16px]";

export function LandingNav() {
  return (
    <header className="flex h-16 items-center justify-between gap-3 md:h-20">
      <BeeArrival>
        <Logo />
      </BeeArrival>
      <nav className="flex items-center gap-3 md:gap-5">
        <NavActions />
      </nav>
    </header>
  );
}

export function Hero() {
  return (
    <section className="relative grid items-center gap-10 pt-4 pb-14 md:pt-8 md:pb-20 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
      <div className="min-w-0">
        <p className={EYEBROW}>practise out loud</p>
        <h1 className="mt-5 text-[36px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-[48px] lg:text-[60px]">
          knowing it isn&apos;t enough. <span className="whitespace-nowrap">saying it is.</span>{" "}
          <span className="text-brand-gradient" data-hero-perch>
            {TAGLINE}
          </span>
        </h1>
        <p className="mt-5 max-w-[520px] text-[15px] leading-relaxed text-foreground/70 md:text-[17px]">
          answer real interview questions out loud. get the follow-up, then feedback on what you said and how you said
          it.
        </p>
        <div className="mt-7 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-6">
          <TryFreeCta className="h-[52px] px-7 md:h-[56px] md:px-8" data-bee-land>
            try for free
          </TryFreeCta>
          <span className="text-[14px] text-subtle">
            no sign-up needed ·{" "}
            <Link href="/login" className="hover:text-foreground">
              i already have an account
            </Link>
          </span>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-subtle md:text-[14px]">
          {["answer by voice", "filler words, pace & clarity", "follow-ups on thin answers", "the clear version of every answer"].map((fact) => (
            <li key={fact} className="flex items-center gap-2">
              <HexMark className="size-2" />
              {fact}
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto w-full max-w-[440px] min-w-0 lg:ml-auto">
        <LiveDemo />
      </div>
    </section>
  );
}

const WHY = [
  {
    before: "it's clear in your head",
    after: "you say it out loud",
    body: "knowing an answer and explaining it under pressure are different skills. the only way to build the second is to speak.",
  },
  {
    before: "you keep talking until it feels complete",
    after: "you learn to land the point",
    body: "a vague or wandering answer gets the follow-up a real interviewer would ask, so you learn to get to it the first time.",
  },
  {
    before: "you never hear how you came across",
    after: "you see how you said it",
    body: "filler words, pace, clarity and fluency from your recording, next to the clear version of the answer you meant to give.",
  },
];

export function Why() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>the real problem</p>
        <h2 className={cn(H2, "max-w-[620px]")}>most missed questions aren&apos;t missed for lack of knowing.</h2>
      </Reveal>
      <ul className={cn(GRID_GAP, "grid gap-4 lg:grid-cols-3 lg:gap-5")}>
        {WHY.map(({ before, after, body }, i) => (
          <li key={after}>
            <Reveal delay={i * 80} className="h-full">
              <div className="h-full rounded-3xl border border-line bg-surface/60 p-5 md:p-6">
                <p className="flex items-center gap-2 text-[14px] text-subtle line-through decoration-faint">
                  <X className="size-3.5 shrink-0" />
                  {before}
                </p>
                <h3 className="mt-3 flex items-center gap-2 text-[20px] font-medium tracking-tight md:text-[22px]">
                  <ArrowRight className="size-[18px] shrink-0 text-brand" />
                  {after}
                </h3>
                <p className="mt-3 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

const BEE_WAY = [
  {
    Icon: AudioLines,
    title: "the waggle dance",
    body: "a bee that finds flowers has to dance the directions to the hive. knowing the answer is half the job: 30% of your score is how you say it.",
  },
  {
    Icon: Route,
    title: "practice flights",
    body: "young bees fly short loops round the hive to learn the way before they ever forage. a mock interview is your practice flight.",
  },
  {
    Icon: Hexagon,
    title: "one cell at a time",
    body: "comb goes up cell by cell. a few questions a day and a streak you keep will beat a weekend of cramming.",
  },
  {
    Icon: Droplet,
    title: "nectar into honey",
    body: "nectar only becomes honey with work, and raw answers are the same. see what landed, what was missing and the answer to aim for, then try again.",
  },
];

/** The brand idea: steady work, the way bees do it. */
export function BeeWay() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>the bee way</p>
        <h2 className={cn(H2, "max-w-[620px]")}>bees don&apos;t cram. they show up every day.</h2>
        <p className={cn(LEAD, "max-w-[560px]")}>
          a honeybee makes about a twelfth of a teaspoon of honey in its whole life. the hive still fills up, one small
          trip at a time. interview prep works the same way.
        </p>
      </Reveal>
      <ul className={cn(GRID_GAP, "grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:gap-5")}>
        {BEE_WAY.map(({ Icon, title, body }, i) => (
          <li key={title}>
            <Reveal delay={i * 80} className="h-full">
              <div className="h-full rounded-3xl border border-line bg-surface/60 p-5 md:p-6">
                <span className="hex inline-flex h-12 w-14 items-center justify-center bg-brand text-primary-foreground">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-5 text-[18px] font-medium md:text-[19px]">{title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>how it works</p>
        <h2 className={H2}>pick a topic. say it. fix how it came out.</h2>
      </Reveal>
      <ol className={cn(GRID_GAP, "grid gap-6 lg:grid-cols-3 lg:gap-5")}>
        <Step
          n={1}
          title="pick your domain"
          body="seven domains at three difficulties, with 3 to 10 questions. narrow it to the topics you want, or let it lean towards your weakest."
        >
          <div className="flex flex-wrap gap-2">
            {DOMAINS.map((d, i) => (
              <span
                key={d.value}
                className={cn(
                  "rounded-full border px-3 py-1 text-[13px]",
                  i === 0 ? "border-brand bg-bubble text-brand" : "border-line text-foreground/70",
                )}
              >
                {d.short}
              </span>
            ))}
          </div>
        </Step>
        <Step
          n={2}
          delay={80}
          title="say it like it's the real thing"
          body="out loud by default, typing when you need it. fix anything misheard in the transcript before it's scored."
        >
          <div className="flex items-center gap-4">
            <span className="relative inline-flex size-12 shrink-0 items-center justify-center">
              <span className="absolute inset-0 animate-ring-pulse rounded-full border border-brand" />
              <span className="relative inline-flex size-full items-center justify-center rounded-full bg-brand text-primary-foreground">
                <Mic className="size-5" strokeWidth={1.75} />
              </span>
            </span>
            <p className="text-[14px] leading-relaxed text-foreground/80">
              &ldquo;so first i&apos;d look at the retrieval{" "}
              <span className="whitespace-nowrap">
                step
                <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-caret bg-brand" />
                &rdquo;
              </span>
            </p>
          </div>
        </Step>
        <Step
          n={3}
          delay={160}
          last
          title="see what got lost"
          body="a score out of 100, the points you missed, notes on how you said it, and the clear version to say next time."
        >
          <div className="w-full">
            <p className="text-[28px] leading-none font-medium tabular-nums">
              68<span className="text-[15px] text-subtle"> / 100</span>
            </p>
            <SplitBar className="mt-4" />
          </div>
        </Step>
      </ol>
    </section>
  );
}

/**
 * One step: a hexagon number on a dashed honey trail that leads to the next
 * step (across on desktop, down on phones), then a card with the picture on
 * top, so every card's title starts at the same height.
 */
function Step({
  n,
  title,
  body,
  children,
  delay,
  last,
}: {
  n: number;
  title: string;
  body: string;
  children: React.ReactNode;
  delay?: number;
  last?: boolean;
}) {
  return (
    <li className="min-w-0">
      <Reveal delay={delay} className="flex h-full gap-4 lg:flex-col lg:gap-5">
        <div className="flex shrink-0 flex-col items-center lg:flex-row" aria-hidden>
          <span className="hex inline-flex h-10 w-[46px] shrink-0 items-center justify-center bg-brand text-[15px] font-semibold text-primary-foreground tabular-nums">
            {n}
          </span>
          {!last && (
            <span className="how-connector mt-2 -mb-6 w-0 flex-1 border-l-2 border-dashed border-brand/40 lg:mt-0 lg:-mr-5 lg:mb-0 lg:ml-3 lg:h-0 lg:w-auto lg:border-t-2 lg:border-l-0" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col rounded-3xl border border-line bg-surface/60 p-4 md:p-5">
          <div className="flex min-h-[132px] items-center rounded-2xl border border-line/70 bg-background/40 px-4 py-4 lg:h-[156px]">
            {children}
          </div>
          <h3 className="mt-5 text-[18px] font-medium md:text-[20px]">{title}</h3>
          <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
        </div>
      </Reveal>
    </li>
  );
}

/** The 70 / 30 split behind every session score. */
function SplitBar({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="flex h-2 gap-1" aria-hidden>
        <span className="w-[70%] rounded-full bg-brand" />
        <span className="w-[30%] rounded-full bg-brand/40" />
      </div>
      <div className="mt-2 flex text-[12px] text-subtle md:text-[13px]">
        <span className="w-[70%]">70% what you said</span>
        <span className="w-[30%] whitespace-nowrap">30% how</span>
      </div>
    </div>
  );
}

const COVERS = [
  ["answers", "score, next-time tip, strengths, gaps and a suggested answer per question"],
  ["communication", "clarity, pace, filler words — plus grammar, pronunciation and fluency from your recording"],
  ["summary", "what you do well and where points drop"],
  ["progress", "before → after on retries, every session saved to your profile"],
];

export function ReportCovers() {
  return (
    <section className={cn(SECTION, "grid gap-10 lg:grid-cols-2 lg:gap-16")}>
      <Reveal className="min-w-0">
        <p className={EYEBROW}>the report</p>
        <h2 className={H2}>see what you said, and how it came across.</h2>
        <p className={cn(LEAD, "max-w-[440px]")}>
          one page after every session. open any question to see what landed, what got lost, and the clear way to say
          it.
        </p>
        <SplitBar className="mt-8 max-w-[440px]" />
        <dl className="mt-8 border-b border-line">
          {COVERS.map(([term, desc]) => (
            <div key={term} className="flex items-start justify-between gap-6 border-t border-line py-4 md:py-[18px]">
              <dt className="text-[15px] md:text-[16px]">{term}</dt>
              <dd className="max-w-[64%] min-w-0 text-right text-[13px] text-foreground/65 md:text-[14px]">{desc}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
      <Reveal delay={120} className="mx-auto w-full max-w-[460px] min-w-0 lg:ml-auto">
        <FeedbackPreview />
      </Reveal>
    </section>
  );
}

const TOPIC_CHIPS = DOMAINS.flatMap((d) => TOPICS[d.value].map((topic) => ({ domain: d.short, topic })));
const HALF = Math.ceil(TOPIC_CHIPS.length / 2);

export function Domains() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>what you can practise</p>
        <h2 className={cn(H2, "max-w-[620px]")}>seven domains, {TOPIC_CHIPS.length} topics, or type your own.</h2>
      </Reveal>
      {/* The rows are wider than the column; the sides fade out. */}
      <div className={cn(GRID_GAP, "space-y-3 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]")}>
        <ChipRow chips={TOPIC_CHIPS.slice(0, HALF)} />
        <ChipRow chips={TOPIC_CHIPS.slice(HALF)} reverse />
      </div>
      <Link href="/interview-questions" className="mt-6 inline-flex items-center gap-1.5 text-[14px] text-brand hover:brightness-110 md:mt-8">
        browse all the questions <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

function ChipRow({ chips, reverse }: { chips: typeof TOPIC_CHIPS; reverse?: boolean }) {
  return (
    <div className={cn("marquee", reverse && "marquee-reverse")}>
      {/* Twice, so the loop has no seam; the copy is hidden from screen readers. */}
      {[false, true].map((copy) => (
        <ul key={String(copy)} aria-hidden={copy} className="flex shrink-0 gap-3 pr-3">
          {chips.map(({ domain, topic }) => (
            <li
              key={`${domain}-${topic}`}
              className="rounded-full border border-line bg-surface/60 px-4 py-2 text-[14px] whitespace-nowrap"
            >
              <span className="text-subtle">{domain} · </span>
              {topic}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export function FaqSection() {
  return (
    <section className={cn(SECTION, "grid gap-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16")}>
      <Reveal>
        <p className={EYEBROW}>questions</p>
        <h2 className={H2}>before you start.</h2>
      </Reveal>
      <Reveal delay={80} className="min-w-0">
        <Faq />
      </Reveal>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="relative border-t border-line">
      <div className="landing-glow-center pointer-events-none absolute inset-0" aria-hidden />
      <Reveal className="relative flex flex-col items-center py-16 text-center md:py-24">
        <h2 className="max-w-[640px] text-[30px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance md:text-[48px]">
          say it out loud. <span className="text-brand-gradient">{TAGLINE}</span>
        </h2>
        <p className={cn(LEAD, "max-w-[420px]")}>
          three questions, out loud. see what landed and what to say next time.
        </p>
        <TryFreeCta className="mt-8 h-[52px] px-8 md:h-[56px]" data-bee-land>
          try for free
        </TryFreeCta>
        <p className="mt-4 text-[14px] text-subtle">
          your first {DEFAULT_TRIAL_SESSIONS} are free with no account. sign up free for unlimited.
        </p>
      </Reveal>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="flex flex-col gap-4 border-t border-line py-8 sm:flex-row sm:items-center sm:justify-between md:py-10">
      <Logo className="text-[17px]" />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-subtle">
        <Link href="/interview-questions" className="hover:text-foreground">interview questions</Link>
        <Link href="/privacy" className="hover:text-foreground">privacy</Link>
        <Link href="/terms" className="hover:text-foreground">terms</Link>
        <Link href="/contact" className="hover:text-foreground">contact</Link>
        <span className="hidden sm:inline">{TAGLINE}</span>
      </div>
    </footer>
  );
}
