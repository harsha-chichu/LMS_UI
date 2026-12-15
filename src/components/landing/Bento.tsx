import { COMB_GRID, CombHex, combCellClass, combStyle } from "@/components/brand/Comb";
import { QueenCrown } from "@/components/brand/Bee";
import { QueenBee } from "@/components/brand/QueenBee";
import { StreakFlame } from "@/components/common/StreakFlame";
import { FeedbackPreview } from "@/components/landing/FeedbackPreview";
import { Reveal } from "@/components/landing/Reveal";
import { EYEBROW, GRID_GAP, H2, LEAD, SECTION } from "@/components/landing/styles";
import { ScoreRing } from "@/components/report/ScoreRing";
import { cn } from "@/lib/utils";

/** What you get after the answer, shown with example data in the app's own visuals. */
export function Bento() {
  return (
    <section className={SECTION}>
      <Reveal>
        <p className={EYEBROW}>after every session</p>
        <h2 className={cn(H2, "max-w-[620px]")}>fix how you say it, not just what you know.</h2>
        <p className={cn(LEAD, "max-w-[540px]")}>
          every session shows whether the answer got lost in the content or the delivery, then lets you say it again until it lands.
        </p>
      </Reveal>

      <div className={cn(GRID_GAP, "grid gap-4 md:grid-cols-2 lg:grid-cols-6 lg:gap-5")}>
        <ReportCell />

        <Cell
          className="lg:col-span-3"
          title="how you said it counts"
          body="clarity, pace, confidence and filler words, heard from your recording, not guessed from a transcript."
        >
          <div className="w-full space-y-3">
            {COMMUNICATION.map(([label, level]) => (
              <div key={label} className="flex items-center justify-between gap-4 text-[14px]">
                <span className="text-foreground/80">{label}</span>
                <span className="flex gap-1" role="img" aria-label={`${level} out of 5`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <span key={i} className={cn("h-1.5 w-5 rounded-full sm:w-7", i < level ? "bg-brand" : "bg-track")} />
                  ))}
                </span>
              </div>
            ))}
            <p className="pt-1 text-[13px] text-subtle">said &ldquo;um&rdquo; 4 times — try a short pause instead</p>
          </div>
        </Cell>

        <Cell
          className="lg:col-span-3"
          delay={80}
          title="say it again, hear the difference"
          body="retry the same questions and see before → after, for the session and for every question in it."
        >
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ScoreRing score={68} size={116} />
            <div>
              <p className="text-[15px] text-subtle">
                52 → <span className="font-medium text-foreground">68</span>
              </p>
              <p className="mt-1 text-[22px] leading-none font-medium text-brand">+16</p>
              <p className="mt-1.5 text-[13px] text-subtle">vs the last try</p>
            </div>
          </div>
        </Cell>

        <Cell
          className="lg:col-span-2"
          title="practice that adapts to you"
          body="sessions lean towards your weakest topics, and never repeat a question from your last five."
        >
          <ul className="w-full space-y-3">
            {WEAK_AREAS.map(([topic, score]) => (
              <li key={topic} className="text-[14px]">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-foreground/85">{topic}</span>
                  <span className="text-subtle tabular-nums">{score.toFixed(1)}</span>
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-track">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${score * 10}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Cell>

        <Cell
          className="lg:col-span-2"
          delay={80}
          title="track real progress"
          body="a daily streak, an activity heatmap, questions solved by difficulty and your score trend."
        >
          <div className="w-full">
            <p className="flex items-center gap-2 text-[15px] font-medium">
              <StreakFlame className="size-5" />
              12 day streak
            </p>
            <div className={cn("mt-4", COMB_GRID)} style={combStyle(HEAT_WEEKS)} aria-hidden>
              {HEAT.map((level, i) => (
                <span key={i} className={combCellClass(Math.floor(i / 7))}>
                  <CombHex level={level} fillDelay={Math.floor(i / 7) * 55 + (i % 7) * 12} />
                </span>
              ))}
            </div>
          </div>
        </Cell>

        <Cell
          className="md:col-span-2"
          delay={160}
          title="practise with your hive"
          body="add friends and climb the weekly leaderboard. they see your scores, never your answers."
        >
          <ol className="w-full space-y-2.5">
            {LEADERBOARD.map(([name, score, you], i) => (
              <li
                key={name}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-[14px]",
                  you ? "bg-bubble" : "bg-foreground/[0.03]",
                )}
              >
                <span className="w-4 text-subtle tabular-nums">{i + 1}</span>
                <span className="relative inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-[12px] font-medium text-primary-foreground">
                  {name[0]}
                  {i === 0 && <QueenCrown className="absolute -top-[9px] -left-[7px] w-[16px] -rotate-[24deg]" />}
                </span>
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate">{name}</span>
                  {i === 0 && <QueenBee />}
                </span>
                <span className="font-medium tabular-nums">{score}</span>
              </li>
            ))}
          </ol>
        </Cell>
      </div>
    </section>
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
  ["answers", "a score, strengths, gaps and a suggested answer per question"],
  ["communication", "clarity, pace, filler words, grammar and fluency"],
  ["summary", "what you do well and where points drop"],
];

/** The wide cell: the report itself, with one question opened up using the real report component. */
function ReportCell() {
  return (
    <Reveal className="min-w-0 md:col-span-2 lg:col-span-6">
      <article className="grid gap-8 rounded-3xl border border-line bg-surface/60 p-5 transition-colors hover:border-brand/40 md:p-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <div className="flex min-w-0 flex-col justify-center">
          <h3 className="text-[22px] font-medium tracking-tight md:text-[26px]">the clear version of every answer</h3>
          <p className="mt-3 max-w-[420px] text-[14px] leading-relaxed text-foreground/65 md:text-[15px]">
            one page after every session. open any question to see what landed, what got lost, and how to say it next
            time.
          </p>
          <SplitBar className="mt-7 max-w-[420px]" />
          <dl className="mt-7 border-b border-line">
            {COVERS.map(([term, desc]) => (
              <div key={term} className="flex items-start justify-between gap-6 border-t border-line py-3.5">
                <dt className="text-[14px] md:text-[15px]">{term}</dt>
                <dd className="max-w-[66%] min-w-0 text-right text-[13px] text-foreground/65 md:text-[14px]">{desc}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mx-auto w-full max-w-[460px] min-w-0 lg:mr-0">
          <FeedbackPreview />
        </div>
      </article>
    </Reveal>
  );
}

const COMMUNICATION: [string, number][] = [
  ["clarity", 4],
  ["pace", 5],
  ["confidence", 3],
  ["filler words", 2],
];

const WEAK_AREAS: [string, number][] = [
  ["llms & rag", 4.5],
  ["evaluation", 5.8],
  ["mlops & production", 6.4],
];

const LEADERBOARD: [string, number, boolean][] = [
  ["priya", 82, false],
  ["you", 68, true],
  ["arjun", 61, false],
];

const HEAT_WEEKS = 18;
/** 18 weeks of made-up activity that gets busier towards today. */
const HEAT = Array.from({ length: HEAT_WEEKS * 7 }, (_, i) => {
  const week = Math.floor(i / 7);
  const noise = (i * 37 + week * 11) % 9;
  if (noise < 3 - Math.floor(week / 7)) return 0;
  return Math.min(4, Math.max(1, Math.round((noise / 8) * 2 + week / 6)));
});

function Cell({
  title,
  body,
  children,
  className,
  delay,
}: {
  title: string;
  body: string;
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <Reveal className={cn("min-w-0", className)} delay={delay}>
      <article className="flex h-full flex-col rounded-3xl border border-line bg-surface/60 p-5 transition-colors hover:border-brand/40 md:p-6">
        <div className="flex min-h-[120px] flex-1 items-center">{children}</div>
        <h3 className="mt-5 text-[17px] font-medium md:text-[18px]">{title}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-foreground/65">{body}</p>
      </article>
    </Reveal>
  );
}
