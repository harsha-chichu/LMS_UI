"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card, CardHead } from "@/components/common/Layout";
import { StatusChip, usePracticeStart } from "@/components/profile/focus/shared";
import { useAttempts } from "@/lib/data";
import { type SessionGap, sessionGaps } from "@/lib/insights";
import type { SessionConfig } from "@/types";

const TONE = { "still there": "hot", new: "hot", improved: "plain", fixed: "done" } as const;

const questionLinks = (qs: number[]) =>
  qs.map((n, i) => (
    <span key={n}>
      {i > 0 && (i === qs.length - 1 ? " and " : ", ")}
      <a href={`#q${n}`} className="text-brand underline-offset-2 hover:underline">
        q{n}
      </a>
    </span>
  ));

function detail(g: SessionGap) {
  const now = `${g.now.count} of ${g.now.of}`;
  const before = `${g.before.count} of ${g.before.of}`;
  switch (g.change) {
    case "fixed":
      return <>not in any answer this time. it was in {before} of your answers before.</>;
    case "improved":
      return (
        <>
          in {now} answers this time, down from {before} before.
        </>
      );
    case "still there":
      return (
        <>
          in {now} answers this time{g.questions.length ? <>: {questionLinks(g.questions)}</> : ""}. it was {before} before.
        </>
      );
    case "new":
      return <>showed up in {now} answers{g.questions.length ? <>: {questionLinks(g.questions)}</> : ""}.</>;
  }
}

/**
 * What this session did to the user's habits: which improved, which are still
 * there, which are gone, and what to work on next. Hidden until the session's
 * answers have been analysed.
 */
export function GapsAfterSession({ sessionId, config }: { sessionId: string; config: SessionConfig }) {
  const { data: attempts } = useAttempts();
  const { startOn, pending, starting, error } = usePracticeStart();
  const gaps = attempts ? sessionGaps(attempts, sessionId) : null;
  if (!gaps?.length) return null;

  const next = gaps.find((g) => g.change === "still there" || g.change === "new");
  // Practise it on the topics where it showed up in this session.
  const nextTopics = next
    ? [
        ...new Set(
          attempts!
            .filter((a) => a.session_id === sessionId && a.weaknesses?.some((w) => w.category === next.category))
            .flatMap((a) => a.topics),
        ),
      ]
    : [];

  return (
    <Card className="mt-3.5">
      <CardHead label="your gaps after this session">
        <Link href="/profile" className="text-brand hover:brightness-110">
          all your habits
        </Link>
      </CardHead>
      <ul className="mt-2">
        {gaps.map((g) => (
          <li key={g.category} className="border-t border-line py-3.5 first:border-t-0">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[15px] font-medium">{g.label}</span>
              <StatusChip tone={TONE[g.change]}>{g.change}</StatusChip>
            </div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-foreground/85 tabular-nums">{detail(g)}</p>
          </li>
        ))}
      </ul>
      {next && (
        <div className="mt-2 rounded-[14px] border border-brand/35 bg-brand/10 p-4">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-brand uppercase">next up</p>
          <p className="mt-1 text-[16px] font-semibold">{next.headline}</p>
          <p className="mt-1 text-[14px] leading-relaxed text-foreground/85">{next.tip}</p>
          <button
            type="button"
            disabled={pending}
            onClick={() => startOn("next", config.domain, config.difficulty, nextTopics)}
            className="mt-3 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-medium text-primary-foreground transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
          >
            {pending && starting === "next" ? (
              "preparing…"
            ) : (
              <>
                practise it <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
              </>
            )}
          </button>
          {error && starting === "next" && (
            <p role="alert" className="mt-2 text-[13px] text-brand">
              {error}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
