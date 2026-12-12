"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Lightbulb, TrendingUp } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LostBee } from "@/components/brand/Bee";
import { Confetti } from "@/components/common/Confetti";
import { AppColumn, BackHeader, Card, CardHead, ProfileColumn, SectionLabel } from "@/components/common/Layout";
import { PillButton, PillLink } from "@/components/common/PillButton";
import { SaveButton } from "@/components/common/SaveButton";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { HoneyBadge } from "@/components/profile/Milestones";
import { Arc, Bar, Tag } from "@/components/profile/parts";
import { GapsAfterSession } from "@/components/report/GapsAfterSession";
import { QuestionDetail } from "@/components/report/QuestionDetail";
import { balanceLabel, radarInsight, type RadarAxis } from "@/components/report/radar";
import { ScoreRing } from "@/components/report/ScoreRing";
import { SkillRadar } from "@/components/report/SkillRadar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ANSWER_WEIGHT, COMMUNICATION_WEIGHT, domainShort } from "@/lib/constants";
import { useStartSession } from "@/hooks/useStartSession";
import { useBillingStatus } from "@/lib/billing/client";
import { clearFreshReport, isFreshReport, reportCelebration } from "@/lib/celebrate";
import { useAttempts, useCompletedSessions, useProfile, useSessionRow } from "@/lib/data";
import { celebrateInHive } from "@/lib/hive-moment";
import { buzz } from "@/lib/haptics";
import { SOLVED_SCORE } from "@/lib/mastery";
import { readSeen } from "@/lib/milestone-seen";
import { cn } from "@/lib/utils";
import type { MetricReading, Report } from "@/types";

export function ReportView() {
  const { id } = useParams<{ id: string }>();
  const { data: row, error, isLoading } = useSessionRow(id);
  // Opened from a profile tab: go back to that tab rather than the dashboard.
  const from = useSearchParams().get("from");
  const { data: profile } = useProfile();
  // A free-trial user has no profile yet; back goes to setup.
  const backHref = profile?.anonymous ? "/setup" : from === "sessions" || from === "saved" ? `/profile?tab=${from}` : "/profile";
  // Just finished in this tab (SessionScreen marks it): celebrate once. The mark is used up, so reopening never does.
  const [fresh] = useState(() => isFreshReport(id));
  useEffect(() => {
    if (!fresh) return;
    clearFreshReport(id);
    // The session's cell in the hive fills, and seals at HONEY_SCORE or more (YourHive). Set before the report
    // loads, so the hive never shows the cell full first.
    celebrateInHive(id);
  }, [fresh, id]);
  if (isLoading) return <ReportSkeleton title="session report" href={backHref} />;

  if (error || !row?.report) {
    return (
      <AppColumn className="flex min-h-dvh flex-col items-center justify-center gap-6 text-center">
        {row?.status !== "in_progress" && <LostBee />}
        <p className="text-[17px]">
          {row?.status === "in_progress" ? "this session isn't finished yet." : "we couldn't find that report."}
        </p>
        {row?.status === "in_progress" ? (
          <PillLink href={`/session/${row.id}`}>continue the session</PillLink>
        ) : (
          <PillLink href="/profile?tab=sessions">see your sessions</PillLink>
        )}
      </AppColumn>
    );
  }
  return <ReportBody report={row.report} sessionId={row.id} backHref={backHref} fresh={fresh} />;
}

/** Placeholder cards in the report's layout, shown while it loads. */
export function ReportSkeleton({ title, href }: { title: string; href: string }) {
  const block = "comb-skeleton rounded-[18px]";
  return (
    <ProfileColumn className="pb-12">
      <BackHeader title={title} href={href} />
      <div aria-busy="true" aria-label="loading" className="grid gap-3.5 pt-2 lg:grid-cols-2 lg:items-start">
        <div className="grid gap-3.5">
          <div className={cn(block, "h-[232px]")} />
          <div className={cn(block, "h-[260px]")} />
        </div>
        <div className="grid gap-3.5">
          <div className={cn(block, "h-[150px]")} />
          <div className={cn(block, "h-[170px]")} />
          <div className={cn(block, "h-[170px]")} />
        </div>
      </div>
    </ProfileColumn>
  );
}

/** A finished report. Friends get a read-only view without save or practice actions. */
export function ReportBody({
  report,
  sessionId,
  friend,
  backHref = "/profile",
  fresh,
}: {
  report: Report;
  sessionId: string;
  friend?: { id: string; name: string };
  backHref?: string;
  /** Just finished: celebrate a personal best or a new milestone, if there is one. */
  fresh?: boolean;
}) {
  const { config, communication: comm } = report;
  const [open, setOpen] = useOpenQuestion(report.questions.length);

  return (
    <ProfileColumn className="pb-12">
      <BackHeader
        title={friend ? `${friend.name}’s report` : "session report"}
        href={friend ? `/friends/${friend.id}` : backHref}
      />

      {/* Two columns on desktop. On phones the cards flow as one list: score, summary, strengths, improvements, communication. */}
      <div className="grid gap-3.5 pt-2 lg:grid-cols-2 lg:items-start">
        <div className="contents lg:grid lg:min-w-0 lg:gap-3.5">
          <Card className="order-1 lg:order-none">
            <div className="flex items-center gap-5 sm:gap-7">
              <ScoreRing score={report.total} celebrate />
              <dl className="min-w-0 flex-1 space-y-3.5">
                <ScoreLine label="answers" note={`${ANSWER_WEIGHT * 100}% of the total`} value={report.answersScore} />
                <ScoreLine
                  label="communication"
                  note={`${COMMUNICATION_WEIGHT * 100}% of the total`}
                  value={report.communicationScore}
                />
              </dl>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-line pt-4 text-[13px] text-subtle">
              <Tag>{domainShort(config.domain)}</Tag>
              <Tag>{config.difficulty}</Tag>
              <span className="tabular-nums">
                {report.questions.length} question{report.questions.length === 1 ? "" : "s"} · {report.followUps} follow-up
                {report.followUps === 1 ? "" : "s"}
              </span>
            </div>
            {config.topics?.length ? <p className="mt-2 text-[13px] text-subtle">{config.topics.join(" · ")}</p> : null}
            {report.previous && (
              <PreviousTotal previous={report.previous} total={report.total} friend={Boolean(friend)} />
            )}
            {fresh && !friend && <JustFinished sessionId={sessionId} />}
          </Card>

          {report.communicationScore !== null && <SkillBalance report={report} />}

          <Card className="order-6 lg:order-none">
            <CardHead label="communication">
              <span className="tabular-nums">
                {report.communicationScore === null ? "not rated" : `${report.communicationScore}/100`}
              </span>
            </CardHead>
            <dl className="mt-4 space-y-3.5">
              <MetricRow name="clarity" reading={comm.clarity} />
              <MetricRow name="pace" reading={comm.pace} />
              <MetricRow name="confidence" reading={comm.confidence} />
              <MetricRow name="filler words" reading={comm.fillers} />
            </dl>
            {comm.tip && (
              <p className="mt-4 flex gap-2.5 rounded-[14px] bg-surface-2 px-3.5 py-3 text-[14px] leading-relaxed text-foreground/85">
                <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={1.75} />
                {comm.tip}
              </p>
            )}
          </Card>
        </div>

        <div className="contents lg:grid lg:min-w-0 lg:gap-3.5">
          <Card className="order-3 lg:order-none">
            <CardHead label="summary" />
            <p className="mt-3 text-[15px] leading-relaxed text-foreground/90">{report.summary}</p>
          </Card>

          {report.strengths.length > 0 && (
            <Card className="order-4 lg:order-none">
              <CardHead label="strengths" />
              <ul className="mt-3 space-y-3">
                {report.strengths.map((s) => (
                  <li key={s} className="flex gap-3 text-[15px] leading-snug">
                    <Check className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={2} />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {report.improvements.length > 0 && (
            <Card className="order-5 lg:order-none">
              <CardHead label="areas to improve" />
              <ul className="mt-3 space-y-3">
                {report.improvements.map((s) => (
                  <li key={s} className="flex gap-3 text-[15px] leading-snug">
                    <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-subtle" strokeWidth={1.75} />
                    {s}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      {!friend && <GapsAfterSession sessionId={sessionId} config={config} />}

      <div className="mt-8 mb-2.5 flex items-baseline justify-between gap-3 px-1">
        <SectionLabel>question by question</SectionLabel>
        <p className="text-[13px] text-subtle">scores out of 10</p>
      </div>
      <Accordion value={open} onValueChange={(v) => setOpen(v as number[])} className="gap-3">
        {report.questions.map((q, i) => (
          <AccordionItem
            key={i}
            value={i}
            id={`q${i + 1}`}
            className="scroll-mt-4 rounded-[18px] border-0 bg-surface not-last:border-b-0"
          >
            <AccordionTrigger className="items-center gap-3.5 rounded-[18px] px-4 py-4 hover:no-underline sm:px-5 [&_[data-slot=accordion-trigger-icon]]:ml-0 [&_[data-slot=accordion-trigger-icon]]:size-4">
              <Arc
                size={46}
                stroke={3.5}
                fraction={(q.score ?? 0) / 10}
                color={q.score !== null && q.score >= SOLVED_SCORE ? "var(--brand)" : "var(--brand-deep)"}
              >
                <span className="text-[14px] font-medium tabular-nums">{q.score === null ? "–" : q.score.toFixed(1)}</span>
              </Arc>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] leading-snug font-normal text-pretty">{q.text}</span>
                <span className="mt-1 block text-[12px] font-normal text-subtle tabular-nums">
                  question {i + 1} · {q.score === null ? (q.mode ? "not scored" : "skipped") : (q.mode ?? "voice")}
                  <ScoreDelta now={q.score} before={q.previousScore} />
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-5 sm:px-5">
              {friend ? (
                <p className="border-t border-line pt-4 text-[14px] text-subtle">answers and feedback stay private.</p>
              ) : (
                <QuestionDetail
                  q={q}
                  save={<SaveButton sessionId={sessionId} index={i} text={q.text} config={config} label className="-mr-2" />}
                />
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {!friend && <TrialSignUp />}

      {!friend && (
        <div className="mx-auto mt-8 max-w-[520px]">
          <NextSteps sessionId={sessionId} />
          <MembersOnly>
          <Link
            href="/profile?tab=progress"
            className="group mt-3 flex items-center gap-3 rounded-[18px] bg-surface px-5 py-4 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
              <TrendingUp className="size-[18px]" strokeWidth={2} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">view your progress</span>
              <span className="block text-[13px] text-subtle">your scores across sessions</span>
            </span>
            <ArrowRight
              className="size-[18px] shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
              strokeWidth={1.8}
              aria-hidden
            />
          </Link>
          <FeedbackForm sessionId={sessionId} reportContext collapsible className="mt-3" />
          </MembersOnly>
        </div>
      )}
    </ProfileColumn>
  );
}

/**
 * On a report just finished: a new personal best and any milestone this
 * browser hasn't shown yet, with honeycomb confetti once the score has poured
 * in and a short buzz on phones that can. Nothing shows until sessions and
 * attempts have loaded. The confetti unmounts when done, and the buzz is
 * remembered, so showing the cached route again doesn't replay either.
 */
function JustFinished({ sessionId }: { sessionId: string }) {
  const { data: sessions } = useCompletedSessions();
  const { data: attempts, error: attemptsError } = useAttempts();
  const { data: profile } = useProfile();
  const settled = attempts !== undefined || attemptsError !== undefined;
  const userId = profile?.id;
  const celebration = useMemo(
    () =>
      sessions && settled && userId
        ? reportCelebration({ sessionId, sessions, attempts: attempts ?? [], seen: readSeen(userId) })
        : null,
    [sessionId, sessions, attempts, settled, userId],
  );
  const [confettiDone, setConfettiDone] = useState(false);
  const buzzed = useRef(false);
  const any = Boolean(celebration && (celebration.personalBest || celebration.milestones.length > 0));

  useEffect(() => {
    if (!any || buzzed.current) return;
    const t = setTimeout(() => {
      buzzed.current = true;
      buzz();
    }, CONFETTI_DELAY_MS);
    return () => clearTimeout(t);
  }, [any]);

  if (!celebration || !any) return null;
  const { personalBest, milestones } = celebration;
  return (
    <>
      {!confettiDone && <Confetti delay={CONFETTI_DELAY_MS} onDone={() => setConfettiDone(true)} />}
      <ul className="mt-4 space-y-2.5 rounded-[14px] bg-bubble px-3.5 py-3">
        {personalBest && (
          <li className="flex items-center gap-3 text-[14px]">
            <HoneyBadge size={28} />
            <span>
              <span className="font-medium">new personal best</span>
              <span className="text-subtle tabular-nums"> · up from {personalBest.previous}</span>
            </span>
          </li>
        )}
        {milestones.map((m) => (
          <li key={m.key} className="flex items-center gap-3 text-[14px]">
            <HoneyBadge size={28} />
            <span>
              milestone reached · <span className="font-medium">{m.label}</span>
              <span className="text-subtle tabular-nums"> · {m.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The confetti waits for the score ring to pour in (.score-fill: 0.15s delay + 1.1s). */
const CONFETTI_DELAY_MS = 1200;

/** One of the two scores behind the total, as a labelled bar out of 100. */
/**
 * Which questions are open: the first, or the one a `#q{n}` link points at
 * (evidence links on the profile's focus tab), scrolled into view.
 */
function useOpenQuestion(count: number) {
  const [open, setOpen] = useState<number[]>(() => {
    const n = typeof window === "undefined" ? 0 : Number(window.location.hash.match(/^#q(\d+)$/)?.[1] ?? 0);
    return [n >= 1 && n <= count ? n - 1 : 0];
  });
  useEffect(() => {
    const target = window.location.hash.match(/^#q\d+$/) && document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ block: "start" });
    // In-page links (e.g. "q2" under your gaps) open that question too.
    const onHash = () => {
      const n = Number(window.location.hash.match(/^#q(\d+)$/)?.[1] ?? 0);
      if (n >= 1 && n <= count) setOpen((prev) => (prev.includes(n - 1) ? prev : [...prev, n - 1]));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [count]);
  return [open, setOpen] as const;
}

function ScoreLine({ label, note, value }: { label: string; note: string; value: number | null }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5">
      <dt className="min-w-0 text-[14px]">
        {label}
        <span className="block text-[12px] text-subtle sm:ml-1.5 sm:inline">{value === null ? "not rated" : note}</span>
      </dt>
      <dd className="text-[17px] font-medium tabular-nums">{value ?? "–"}</dd>
      <dd className="col-span-2" aria-hidden>
        <Bar fraction={(value ?? 0) / 100} className="h-1.5" />
      </dd>
    </div>
  );
}

/** "52 → 68 · +16 vs your last try", linking to the earlier report. */
function PreviousTotal({
  previous,
  total,
  friend,
}: {
  previous: NonNullable<Report["previous"]>;
  total: number;
  friend: boolean;
}) {
  const delta = total - previous.total;
  const body = (
    <>
      <span className="tabular-nums text-foreground/70">{previous.total}</span>
      <span className="text-subtle"> → </span>
      <span className="tabular-nums">{total}</span>
      <span className={cn("ml-2 tabular-nums", delta > 0 ? "text-brand" : "text-subtle")}>
        {delta > 0 ? `+${delta}` : delta === 0 ? "same" : delta}
      </span>
      <span className="text-subtle"> vs the last try</span>
    </>
  );
  return friend ? (
    <p className="mt-3 text-[14px]">{body}</p>
  ) : (
    <Link href={`/report/${previous.sessionId}`} className="mt-3 block text-[14px] hover:brightness-125">
      {body}
    </Link>
  );
}

/** " · +1.2 vs last time", after a question's meta line. */
function ScoreDelta({ now, before }: { now: number | null; before: number | null | undefined }) {
  if (before === undefined || now === null) return null;
  const delta = Math.round((now - (before ?? 0)) * 10) / 10;
  return (
    <>
      {" · "}
      <span className={cn(delta > 0 && "text-brand")}>
        {delta === 0 ? "same as" : delta > 0 ? `+${delta.toFixed(1)} vs` : `${delta.toFixed(1)} vs`} last time
      </span>
    </>
  );
}

/** The answers score and the four communication ratings (0–5 bars, scaled to 0–100) as one pentagon. */
function SkillBalance({ report }: { report: Report }) {
  const { communication: comm } = report;
  const axes: RadarAxis[] = [
    { label: "answers", value: report.answersScore },
    { label: "clarity", value: comm.clarity.level * 20 },
    { label: "pace", value: comm.pace.level * 20 },
    { label: "confidence", value: comm.confidence.level * 20 },
    { label: "filler words", value: comm.fillers.level * 20 },
  ];
  const insight = radarInsight(axes);

  return (
    <Card className="order-2 lg:order-none">
      <CardHead label="skill balance">{balanceLabel(axes.map((a) => a.value))}</CardHead>
      <div className="flex justify-center pt-1.5">
        <SkillRadar axes={axes} />
      </div>
      <p className="mt-3.5 rounded-[14px] bg-surface-2 px-3.5 py-3 text-[14px] leading-relaxed text-foreground/85">
        {"even" in insight ? (
          <>
            a balanced shape. everything is close to <b className="font-semibold text-foreground">{insight.even}</b>.
          </>
        ) : (
          <>
            strongest: <b className="font-semibold text-foreground">{insight.strongest}</b>. the dent at{" "}
            <b className="font-semibold text-foreground">{insight.weakest}</b> is the quickest win next time.
          </>
        )}
      </p>
    </Card>
  );
}

function MetricRow({ name, reading }: { name: string; reading: MetricReading }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
      <dt className="text-[14px]">{name}</dt>
      <dd className="text-[13px] text-foreground/70">{reading.label}</dd>
      <dd className="col-span-2 grid grid-cols-5 gap-1" aria-label={`${reading.level} of 5`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={cn("h-1.5 rounded-full", i < reading.level ? "bg-brand" : "bg-track")} />
        ))}
      </dd>
    </div>
  );
}

/** Progress and feedback need an account; a free-trial user sees TrialSignUp instead. */
function MembersOnly({ children }: { children: React.ReactNode }) {
  const { data: profile } = useProfile();
  return profile && !profile.anonymous ? children : null;
}

/** On a free-trial report: sign up to keep it and get more free sessions. */
function TrialSignUp() {
  const { data: profile } = useProfile();
  const { data: status } = useBillingStatus();
  if (!profile?.anonymous) return null;
  const more = status?.afterSignup ?? 5;
  return (
    <div className="mx-auto mt-8 max-w-[520px] rounded-[18px] border border-brand/40 bg-brand/[0.06] px-5 py-5">
      <p className="text-[17px] font-medium">keep this report</p>
      <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/75">
        this was your free session. sign up to save it to your profile{more > 0 ? ` and get ${more} more sessions, free` : ""}.
      </p>
      <PillLink href={`/signup?${new URLSearchParams({ next: "/setup" })}`} arrow className="mt-4 h-11 px-6">
        sign up free
      </PillLink>
    </div>
  );
}

/** Retry the same questions, or pick new settings on the setup page. */
function NextSteps({ sessionId }: { sessionId: string }) {
  const { retry, pending, error } = useStartSession();

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <PillButton size="lg" arrow={!pending} disabled={pending} onClick={() => retry(sessionId)} className="sm:flex-1">
          {pending ? "loading your questions…" : "try again"}
        </PillButton>
        <PillLink
          href="/setup"
          size="lg"
          className="border border-foreground/15 bg-transparent text-foreground hover:bg-foreground/5 hover:brightness-100 sm:flex-1"
        >
          new session
        </PillLink>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-center text-[13px] text-brand">
          {error}
        </p>
      )}
    </>
  );
}
