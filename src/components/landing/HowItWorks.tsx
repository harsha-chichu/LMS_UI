"use client";

import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/landing/Reveal";
import { DOMAINS } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * "how it works" as a scroll story. On desktops with room and motion allowed
 * (the `.how-story` media query in globals.css), the section pins while you
 * scroll through it: the steps on the left light up one at a time beside a
 * honey rail that fills, and one large picture on the right changes to match.
 * Everywhere else (phones, reduced motion, short windows, no script) it's a
 * stack of cards that rise in one by one (`.how-stack`). Both are in the HTML;
 * CSS shows one, so nothing jumps when the page hydrates.
 *
 * Each picture comes alive when its step is shown: the domain chips pop in,
 * the transcript types itself out, the score counts up and its bar fills.
 */

const STEPS = [
  {
    title: "pick your domain",
    body: "seven domains at three difficulties, with 3 to 10 questions. narrow it to the topics you want, or let it lean towards your weakest.",
    Picture: DomainsPicture,
  },
  {
    title: "say it like it's the real thing",
    body: "out loud by default, typing when you need it. fix anything misheard in the transcript before it's scored.",
    Picture: SpeakPicture,
  },
  {
    title: "see what got lost",
    body: "a score out of 100, the points you missed, notes on how you said it, and the clear version to say next time.",
    Picture: ScorePicture,
  },
];

const EYEBROW = "text-[13px] text-brand md:text-[14px]";
const H2 = "mt-3 text-[26px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance md:text-[38px]";
const num = (i: number) => String(i + 1).padStart(2, "0");

const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function HowItWorks() {
  return (
    <section className="border-t border-line">
      <Story />
      <Stack />
    </section>
  );
}

function Header() {
  return (
    <>
      <p className={EYEBROW}>how it works</p>
      <h2 className={H2}>pick a topic. say it. fix how it came out.</h2>
    </>
  );
}

/** Desktop: the pinned scroll story. The tall outer box is the scroll distance; the inner one sticks. */
function Story() {
  const outer = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const box = outer.current;
    if (!box) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = box.getBoundingClientRect();
      const travel = r.height - innerHeight;
      const progress = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 0;
      if (rail.current) rail.current.style.transform = `scaleY(${progress})`;
      setActive(Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, []);

  // Clicking a step scrolls to where that step is shown.
  const goTo = (i: number) => {
    const box = outer.current;
    if (!box) return;
    const travel = box.offsetHeight - innerHeight;
    const top = box.getBoundingClientRect().top + scrollY + (travel * (i + 0.5)) / STEPS.length;
    scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div ref={outer} className="how-story relative h-[300vh]">
      <div className="sticky top-0 flex h-dvh flex-col justify-center py-16">
        <Header />
        <div className="mt-12 grid grid-cols-[1fr_1.1fr] items-center gap-14">
          <ol className="relative flex flex-col gap-2 pl-8">
            {/* The rail: a faint track and the honey fill that grows as you scroll through the section. */}
            <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[2px] rounded-full bg-line" />
            <span
              ref={rail}
              aria-hidden
              style={{ transform: "scaleY(0)" }}
              className="absolute top-2 bottom-2 left-0 w-[2px] origin-top rounded-full bg-brand shadow-[0_0_12px_var(--brand)]"
            />
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={active === i ? "step" : undefined}
                  className={cn(
                    "w-full rounded-2xl py-4 text-left transition-opacity duration-500",
                    active === i ? "opacity-100" : "opacity-35 hover:opacity-60",
                  )}
                >
                  <span className="text-[14px] text-brand tabular-nums">{num(i)}</span>
                  <span className="mt-1 block text-[22px] font-medium tracking-tight">{step.title}</span>
                  {/* The text opens under the active step only. */}
                  <span
                    className={cn(
                      "grid transition-[grid-template-rows] duration-500 ease-out",
                      active === i ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <span className="overflow-hidden">
                      <span className="block pt-2.5 text-[15px] leading-relaxed text-foreground/65">{step.body}</span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <div className="relative h-[360px] overflow-hidden rounded-3xl border border-line bg-surface/60" aria-hidden>
            <div className="landing-glow-center pointer-events-none absolute inset-0 opacity-60" />
            {STEPS.map(({ title, Picture }, i) => (
              <div
                key={title}
                className={cn(
                  "absolute inset-0 flex items-center justify-center p-10 transition-[opacity,transform] duration-500 ease-out",
                  active === i ? "opacity-100" : "pointer-events-none opacity-0",
                  active === i ? "translate-y-0 scale-100" : i < active ? "-translate-y-6 scale-[0.97]" : "translate-y-6 scale-[0.97]",
                )}
              >
                <Picture key={String(active === i)} active={active === i} large />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Phones, reduced motion and short windows: cards that rise in one by one. */
function Stack() {
  return (
    <div className="how-stack py-12 md:py-20">
      <Reveal>
        <Header />
      </Reveal>
      <ol className="mt-8 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-5">
        {STEPS.map(({ title, body, Picture }, i) => (
          <li key={title} className="min-w-0">
            <Reveal delay={i * 120} className="h-full">
              <StackCard n={i} title={title} body={body} Picture={Picture} />
            </Reveal>
          </li>
        ))}
      </ol>
    </div>
  );
}

function StackCard({ n, title, body, Picture }: { n: number; title: string; body: string; Picture: typeof DomainsPicture }) {
  const [ref, shown] = useShown<HTMLDivElement>();
  return (
    <div ref={ref} className="flex h-full flex-col rounded-3xl border border-line bg-surface/60 p-4 md:p-5">
      <div className="flex min-h-[132px] items-center rounded-2xl border border-line/70 bg-background/40 p-4 md:h-[164px]">
        <Picture key={String(shown)} active={shown} />
      </div>
      <span className="mt-5 text-[13px] text-brand tabular-nums md:text-[14px]">{num(n)}</span>
      <h3 className="mt-1.5 text-[18px] font-medium md:text-[20px]">{title}</h3>
      <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">{body}</p>
    </div>
  );
}

/** True once the element has scrolled into view. */
function useShown<T extends Element>() {
  const ref = useRef<T>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShown(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, shown] as const;
}

type PictureProps = { active: boolean; large?: boolean };

/** The seven domains; they pop in one after another (CSS: .how-pop). */
function DomainsPicture({ active, large }: PictureProps) {
  return (
    <div data-active={active ? "" : undefined} className={cn("flex flex-wrap gap-2", large && "max-w-[380px] justify-center gap-2.5")}>
      {DOMAINS.map((d, i) => (
        <span
          key={d.value}
          style={{ animationDelay: `${i * 70}ms` }}
          className={cn(
            "how-pop rounded-full border px-3 py-1 text-[13px]",
            large && "px-4 py-1.5 text-[15px]",
            i === 0 ? "border-brand bg-bubble text-brand" : "border-line text-foreground/70",
          )}
        >
          {d.short}
        </span>
      ))}
    </div>
  );
}

const SPOKEN = "so first i'd look at the retrieval step";
const LAST_WORD = SPOKEN.lastIndexOf(" ") + 1;

/** A live answer: the mic pulses and the transcript types itself out. */
function SpeakPicture({ active, large }: PictureProps) {
  // Remounted (keyed on `active`) each time the step is shown, so typing starts from the top.
  const animate = active && !reducedMotion();
  const [typed, setTyped] = useState(animate ? 0 : SPOKEN.length);
  useEffect(() => {
    if (!animate) return;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setTyped(i);
      if (i >= SPOKEN.length) clearInterval(timer);
    }, 38);
    return () => clearInterval(timer);
  }, [animate]);

  return (
    <div className={cn("flex items-center gap-4", large && "max-w-[400px] flex-col gap-6 text-center")}>
      <span className={cn("relative inline-flex size-12 shrink-0 items-center justify-center", large && "size-16")}>
        <span className="absolute inset-0 animate-ring-pulse rounded-full border border-brand" />
        <span className="relative inline-flex size-full items-center justify-center rounded-full bg-brand text-primary-foreground">
          <Mic className={cn("size-5", large && "size-6")} strokeWidth={1.75} />
        </span>
      </span>
      <p className={cn("text-[14px] leading-relaxed text-foreground/80", large && "min-h-[3.5em] text-[18px]")}>
        &ldquo;{SPOKEN.slice(0, Math.min(typed, LAST_WORD))}
        {/* The last word, the caret and the closing quote never wrap apart. */}
        <span className="whitespace-nowrap">
          {SPOKEN.slice(LAST_WORD, Math.max(typed, LAST_WORD))}
          <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-caret bg-brand" />
          &rdquo;
        </span>
      </p>
    </div>
  );
}

const SCORE = 68;

/** The report: the score counts up and the 70 / 30 bar fills. */
function ScorePicture({ active, large }: PictureProps) {
  // Remounted (keyed on `active`) each time the step is shown, so it counts up from 0.
  const animate = active && !reducedMotion();
  const [score, setScore] = useState(animate ? 0 : SCORE);
  const [filled, setFilled] = useState(!animate);
  useEffect(() => {
    if (!animate) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, (now - start) / 1100);
      setScore(Math.round(SCORE * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    // After the empty bar has been painted, so the fill transitions in.
    const fill = setTimeout(() => setFilled(true), 60);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(fill);
    };
  }, [animate]);

  return (
    <div className={cn("w-full", large && "max-w-[360px]")}>
      <p className={cn("text-[28px] leading-none font-medium tabular-nums", large && "text-[56px]")}>
        {score}
        <span className={cn("text-[15px] text-subtle", large && "text-[20px]")}> / 100</span>
      </p>
      <div className={cn("mt-4 flex h-2 gap-1", large && "mt-6 h-2.5")} aria-hidden>
        <span className="w-[70%]">
          <span className={cn("block h-full origin-left rounded-full bg-brand transition-transform duration-[1100ms] ease-out", !filled && "scale-x-0")} />
        </span>
        <span className="w-[30%]">
          <span
            className={cn("block h-full origin-left rounded-full bg-brand/40 transition-transform delay-500 duration-700 ease-out", !filled && "scale-x-0")}
          />
        </span>
      </div>
      <div className={cn("mt-2 flex text-[12px] text-subtle md:text-[13px]", large && "text-[14px] md:text-[14px]")}>
        <span className="w-[70%]">70% what you said</span>
        <span className="w-[30%] whitespace-nowrap">30% how</span>
      </div>
    </div>
  );
}
