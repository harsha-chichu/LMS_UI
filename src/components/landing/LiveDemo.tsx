"use client";

import { Hexagon, Mic } from "lucide-react";
import { useEffect, useState } from "react";
import { AnswerBubble, FollowUpBlock, ProgressBars, QuestionMeta } from "@/components/session/parts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";

const ANSWER = "i'd check whether the right passage is even in the top-k, then look at chunking and the embedding model.".split(" ");
const FOLLOW_UP = "using only logs, how would you tell a retrieval failure from a generation failure?";
const REPLY = "log the retrieved ids with every response. if the right one is there, it's generation.".split(" ");

const SCORE = 68;

/** The loop's timeline, in ticks. */
const TICK_MS = 100;
const TICKS_PER_WORD = 2;
const ANSWER_AT = 12;
const ANSWER_END = ANSWER_AT + ANSWER.length * TICKS_PER_WORD;
const FOLLOW_UP_AT = ANSWER_END + 8;
const REPLY_AT = FOLLOW_UP_AT + 20;
const REPLY_END = REPLY_AT + REPLY.length * TICKS_PER_WORD;
const REPORT_AT = REPLY_END + 12;
const LOOP_END = REPORT_AT + 62;

const wordsAt = (tick: number, start: number, words: string[]) =>
  Math.max(0, Math.min(words.length, Math.floor((tick - start) / TICKS_PER_WORD)));

/**
 * A session playing on a loop in the landing hero: the answer is "spoken",
 * a follow-up arrives, then the report. With reduced motion it holds on the
 * finished session instead.
 */
export function LiveDemo() {
  const still = useReducedMotion();
  const [ticks, setTicks] = useState(0);

  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => setTicks((t) => (t + 1) % LOOP_END), TICK_MS);
    return () => clearInterval(timer);
  }, [still]);

  // Reduced motion: everything said, no report takeover.
  const tick = still ? REPORT_AT - 1 : ticks;
  const answered = wordsAt(tick, ANSWER_AT, ANSWER);
  const replied = wordsAt(tick, REPLY_AT, REPLY);
  const followUp = tick >= FOLLOW_UP_AT;
  const report = tick >= REPORT_AT;
  const listening = !still && ((tick >= ANSWER_AT && tick < ANSWER_END) || (tick >= REPLY_AT && tick < REPLY_END));
  const scoring = !still && tick >= REPLY_END && tick < REPORT_AT;
  const status = listening ? "listening" : tick < ANSWER_AT ? "your turn" : tick < REPLY_END ? "follow-up" : "scoring…";
  // Seconds into the current answer, for the recording timer.
  const seconds = Math.floor((tick - (tick >= REPLY_AT ? REPLY_AT : ANSWER_AT)) / (1000 / TICK_MS));
  const step = report ? 2 : followUp ? 1 : 0;
  const score = still ? SCORE : Math.max(0, Math.min(SCORE, (tick - REPORT_AT - 3) * 4));

  return (
    <figure
      aria-label="Example of a practice session: a question, a spoken answer, a follow-up, then a score of 68 out of 100"
      className="relative w-full rounded-[28px] border border-foreground/10 bg-surface p-5 shadow-[0_24px_70px_-34px_color-mix(in_srgb,var(--brand)_38%,transparent)] md:p-6"
    >
      {/* Both screens share one grid cell, so the card keeps the taller one's height. */}
      <div className="grid [&>*]:col-start-1 [&>*]:row-start-1" aria-hidden>
        <div className={cn("transition-opacity duration-500", report && "opacity-0")}>
          <div className="flex items-center justify-between gap-4">
            <QuestionMeta>question 3 · ai/ml · medium</QuestionMeta>
            <ProgressBars total={5} current={2} className="[--step-hole:var(--surface)]" />
          </div>
          <p className="mt-3 text-[15px] leading-snug font-medium md:text-[16px]">
            a retrieval-augmented chatbot keeps citing the wrong document. how do you debug it?
          </p>

          <Typed words={ANSWER} shown={answered} typing={listening && answered < ANSWER.length} className="mt-4" />

          <FollowUpBlock
            className={cn(
              "mt-4 transition-[opacity,transform] duration-500 [&>p:last-child]:text-[14px] md:[&>p:last-child]:text-[15px]",
              !followUp && "translate-y-2 opacity-0",
            )}
          >
            {FOLLOW_UP}
          </FollowUpBlock>

          <Typed words={REPLY} shown={replied} typing={listening && replied < REPLY.length} className="mt-4" />

          <div className="mt-5 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-4">
              <Wave live={listening} />
              <span className="relative inline-flex size-12 items-center justify-center">
                {listening && <span className="absolute inset-0 animate-ring-pulse rounded-full border border-brand" />}
                <span
                  className={cn(
                    "relative inline-flex size-full items-center justify-center rounded-full transition-colors duration-300",
                    scoring ? "bg-surface-3 text-brand" : "bg-brand text-primary-foreground",
                  )}
                >
                  {scoring ? (
                    <Hexagon className="size-5 animate-spin [animation-duration:1.6s]" strokeWidth={2} />
                  ) : (
                    <Mic className="size-5" strokeWidth={1.75} />
                  )}
                </span>
              </span>
              <Wave live={listening} reverse />
            </div>
            <span className="flex items-center gap-2 text-[13px] text-subtle">
              {listening && <span className="size-1.5 animate-pulse rounded-full bg-brand" />}
              {status}
              {listening && <span className="text-faint tabular-nums">0:{String(seconds).padStart(2, "0")}</span>}
            </span>
          </div>
        </div>

        <div
          className={cn(
            "flex flex-col items-center justify-center text-center transition-[opacity,transform] duration-500",
            !report && "pointer-events-none translate-y-3 opacity-0",
          )}
        >
          <p className="text-[13px] text-subtle">your report</p>
          <Ring score={score} />
          <p className="mt-5 text-[15px]">
            <span className="text-subtle">52 → </span>
            <span className="font-medium">68</span>
            <span className="text-brand"> · +16 vs the last try</span>
          </p>
          <dl className="mt-6 grid w-full max-w-[300px] grid-cols-3 gap-2 border-t border-line pt-5 text-[12px]">
            {[
              ["answers", "70"],
              ["communication", "64"],
              ["follow-ups", "3"],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="text-[20px] font-medium tabular-nums">{value}</dd>
                <dt className="mt-1 text-subtle">{label}</dt>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-[300px] text-[13px] leading-relaxed text-foreground/70">
            <span className="text-brand">next time · </span>
            lead with the answer, then explain how you&apos;d check it.
          </p>
        </div>
      </div>

      <ol className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-[12px]" aria-hidden>
        {["answer", "follow-up", "report"].map((label, i) => (
          <li key={label} className={cn("transition-colors duration-500", i === step ? "text-foreground" : "text-faint")}>
            <span className="block h-[3px] overflow-hidden rounded-full bg-track">
              <span
                className={cn(
                  "block h-full origin-left rounded-full bg-brand transition-transform duration-500",
                  i <= step ? "scale-x-100" : "scale-x-0",
                )}
              />
            </span>
            <span className="mt-2 block">{label}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

/** Wave heights, so the bars don't move in step. */
const BARS = [0.45, 0.8, 0.6, 1, 0.7];

/** A small level meter beside the mic: dancing while it listens, a row of dots when it doesn't. */
function Wave({ live, reverse }: { live: boolean; reverse?: boolean }) {
  const bars = reverse ? [...BARS].reverse() : BARS;
  return (
    <span className="flex h-6 items-center gap-[3px]">
      {bars.map((h, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] rounded-full transition-[height,background-color] duration-300",
            live ? "animate-wave bg-brand" : "bg-surface-3",
          )}
          style={{ height: live ? `${h * 100}%` : "3px", animationDelay: `${i * -0.18}s` }}
        />
      ))}
    </span>
  );
}

/** An answer bubble that fills in word by word. The unsaid words still take up space, so nothing shifts. */
function Typed({ words, shown, typing, className }: { words: string[]; shown: number; typing: boolean; className?: string }) {
  return (
    <AnswerBubble className={cn("max-w-[85%] px-4 py-3 text-[13px] transition-opacity md:text-[14px] duration-300", shown === 0 && "opacity-0", className)}>
      {words.slice(0, shown).join(" ")}
      {typing && <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-caret bg-brand" />}
      <span className="invisible"> {words.slice(shown).join(" ")}</span>
    </AnswerBubble>
  );
}

function Ring({ score }: { score: number }) {
  const size = 132;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative mt-5" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${(score / 100) * c} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[40px] leading-none font-medium tabular-nums">{score}</span>
        <span className="mt-1.5 text-[12px] text-foreground/70">out of 100</span>
      </div>
    </div>
  );
}
