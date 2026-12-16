import Link from "next/link";
import { ArrowRight, AudioLines, Droplet, Hexagon, LayoutGrid, Route, UserPlus, X, Zap } from "lucide-react";
import { HexMark, Logo } from "@/components/brand/Logo";
import { BeeArrival } from "@/components/brand/BeeArrival";
import { Faq } from "@/components/landing/Faq";
import { LiveDemo } from "@/components/landing/LiveDemo";
import { NavActions } from "@/components/landing/NavActions";
import { Reveal } from "@/components/landing/Reveal";
import { EYEBROW, GRID_GAP, H2, LEAD, SECTION } from "@/components/landing/styles";
import { TryFreeCta } from "@/components/landing/TryFreeCta";
import { TAGLINE } from "@/lib/brand";
import { DEFAULT_TRIAL_SESSIONS } from "@/lib/trial/rules";
import { DOMAINS, TOPICS } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Under both "try for free" buttons: it's all free, and you can start without an account. */
const FREE_NOTE = "100% free · no card · no sign-up to start";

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
    <section className="relative grid items-center gap-10 pt-6 pb-12 md:pt-10 md:pb-16 lg:grid-cols-[1.12fr_1fr] lg:gap-12">
      <div className="min-w-0">
        <p className={EYEBROW}>{TAGLINE}</p>
        <h1 className="mt-5 text-[40px] leading-[1] font-semibold tracking-[-0.045em] text-balance sm:text-[52px] lg:text-[56px]">
          you know the answer. <br className="hidden sm:inline" />
          {/* Kept inline, not a block, so the bee's perch is the full stop rather than the line's far edge. */}
          <span className="text-brand-gradient" data-hero-perch>
            now say it out loud.
          </span>
        </h1>
        <p className="mt-6 max-w-[480px] text-[16px] leading-relaxed text-foreground/70 md:text-[18px]">
          real interview questions, answered by voice. a follow-up when you&apos;re vague, then feedback on what you
          said and how you said it.
        </p>
        {/* Phones: button, its note, then the link. Wider: button and link side by side, the note under both. */}
        <div className="mt-8 grid justify-start justify-items-start gap-x-6 gap-y-3 sm:grid-cols-[auto_auto] sm:items-center">
          <TryFreeCta className="h-[52px] px-7 md:h-[56px] md:px-8" data-bee-land>
            try for free
          </TryFreeCta>
          <Link
            href="/login"
            className="group order-last mt-2 inline-flex items-center gap-1.5 sm:order-none sm:col-start-2 sm:row-start-1 sm:mt-0 text-[15px] text-foreground/80 underline decoration-foreground/25 underline-offset-[6px] transition-colors hover:text-foreground hover:decoration-brand"
          >
            i have an account
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <p className="text-[13px] text-subtle sm:col-span-2 sm:row-start-2">{FREE_NOTE}</p>
        </div>
        <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-line pt-6 text-[13px] text-foreground/70 md:text-[14px] lg:flex-nowrap">
          {["follow-ups on thin answers", "filler words & pace", "the answer to aim for"].map((fact) => (
            <li key={fact} className="flex items-center gap-2 whitespace-nowrap">
              <HexMark className="size-2" />
              {fact}
            </li>
          ))}
        </ul>
      </div>
      <div className="mx-auto w-full max-w-[460px] min-w-0 lg:mr-0 lg:ml-auto">
        <LiveDemo />
      </div>
    </section>
  );
}

const FREE = [
  {
    Icon: Zap,
    title: "start without an account",
    body: `your first ${DEFAULT_TRIAL_SESSIONS} sessions need no sign-up. just press try for free.`,
  },
  {
    Icon: UserPlus,
    title: "keep going with a free account",
    body: "sign up with google or email to keep practising. your sessions and reports come with you.",
  },
  {
    Icon: LayoutGrid,
    title: "every feature included",
    body: "follow-ups, voice feedback, retries, progress and your hive. nothing is held back.",
  },
];

/** The price, said plainly: there isn't one. */
export function FreeSection() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>the price</p>
        <h2 className={H2}>
          it&apos;s free. <span className="text-brand-gradient">all of it.</span>
        </h2>
        <p className={cn(LEAD, "max-w-[520px]")}>no paid plans, no card, nothing to upgrade to.</p>
      </Reveal>
      <ul className={cn(GRID_GAP, "grid gap-4 lg:grid-cols-3 lg:gap-5")}>
        {FREE.map(({ Icon, title, body }, i) => (
          <li key={title}>
            <Reveal delay={i * 80} className="h-full">
              <div className="h-full rounded-3xl border border-line bg-surface/60 p-5 md:p-6">
                <span className="hex inline-flex h-10 w-[46px] items-center justify-center bg-brand text-primary-foreground">
                  <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-4 text-[18px] font-medium md:text-[20px]">{title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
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
                <p className="flex items-center gap-2 text-[14px] text-faint line-through decoration-faint/70">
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
    body: "a bee that finds flowers still has to dance the way home. knowing is half the job; 30% of your score is how you say it.",
  },
  {
    Icon: Route,
    title: "practice flights",
    body: "young bees fly short loops round the hive before they ever forage. a mock interview is yours.",
  },
  {
    Icon: Hexagon,
    title: "one cell at a time",
    body: "comb goes up cell by cell. a few questions a day beats a weekend of cramming.",
  },
  {
    Icon: Droplet,
    title: "nectar into honey",
    body: "raw answers, like nectar, need work. see what was missing, then say it again.",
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
                <span className="hex inline-flex h-10 w-[46px] items-center justify-center bg-brand text-primary-foreground">
                  <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="mt-4 text-[17px] font-medium md:text-[18px]">{title}</h3>
                <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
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
          {FREE_NOTE}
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
