"use client";

import Link from "next/link";
import { BookOpen, Check, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Card, CardHead } from "@/components/common/Layout";
import { answerHref, Sparkline, StatusChip, usePracticeStart } from "@/components/profile/focus/shared";
import { ADAPTIVE, DIFFICULTIES, DOMAINS, domainShort, INSIGHTS } from "@/lib/constants";
import { type Attempt, PRACTICE_COUNT, type TopicMastery, type TopicTrend, topicTrend, unsolvedQuestionIds } from "@/lib/mastery";
import type { Difficulty, Domain } from "@/types";
import { cn } from "@/lib/utils";

const MAX_WEAK = 4;
const FILTERS = ["all", "stuck", "improving", "new"] as const;
type Filter = (typeof FILTERS)[number];

const topicKey = (t: Pick<TopicMastery, "domain" | "difficulty" | "topic">) => `${t.domain}|${t.difficulty}|${t.topic}`;
const scoreText = (t: TopicMastery) => (t.answered === 0 ? "skipped" : t.recentAverage.toFixed(1));

function trendNote(t: TopicMastery, trend: TopicTrend) {
  const gain = t.history.length > 1 ? t.history[t.history.length - 1] - t.history[0] : 0;
  if (trend === "stuck") return `${t.attempts} tries, no real gain`;
  if (trend === "improving") return `+${gain.toFixed(1)} since your first try`;
  if (trend === "new") return "one try so far";
  return `${t.attempts} tries`;
}

/**
 * Weak topics and which way each is going. "all" groups them by domain with a
 * level switch (as before); the other filters list every stuck, improving or
 * new topic. A stuck topic points at its model answer, since practising the
 * same way again won't fix a blind spot. Tapping a topic practises it.
 */
export function TopicTrends({ topics, attempts }: { topics: TopicMastery[]; attempts: Attempt[] }) {
  const { startOn, practiseUnsolved, pending, starting, error } = usePracticeStart();
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [showMastered, setShowMastered] = useState<Set<string>>(new Set());
  const [level, setLevel] = useState<Partial<Record<Domain, Difficulty>>>({});
  if (!topics.length) return null;

  const toggleIn = (set: (update: (prev: Set<string>) => Set<string>) => void, key: string) =>
    set((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  // The newest answer on each topic, for "read the model answer".
  const lastAnswer = new Map<string, Attempt>();
  for (const a of attempts) {
    if (a.skipped) continue;
    for (const topic of a.topics) {
      const key = topicKey({ domain: a.domain, difficulty: a.difficulty, topic });
      const prev = lastAnswer.get(key);
      if (!prev || a.created_at > prev.created_at) lastAnswer.set(key, a);
    }
  }

  const weakAll = topics.filter((t) => !t.mastered);
  const counts: Record<Filter, number> = {
    all: weakAll.length,
    stuck: weakAll.filter((t) => topicTrend(t) === "stuck").length,
    improving: weakAll.filter((t) => topicTrend(t) === "improving").length,
    new: weakAll.filter((t) => topicTrend(t) === "new").length,
  };

  const row = (t: TopicMastery, showWhere: boolean) => {
    const trend = topicTrend(t);
    const key = topicKey(t);
    const last = lastAnswer.get(key);
    return (
      <li key={key} className="border-t border-line first:border-t-0">
        <button
          type="button"
          disabled={pending}
          onClick={() => startOn(key, t.domain, t.difficulty, [t.topic])}
          aria-label={`practise ${t.topic}, ${scoreText(t)}, ${trend}`}
          className="group grid w-full grid-cols-[minmax(0,1fr)_56px_40px_16px] items-center gap-3 rounded-[10px] px-2 py-2.5 text-left transition-colors hover:bg-foreground/[0.05] focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60"
        >
          <span className="min-w-0">
            <span className="block truncate text-[15px] text-foreground/90 group-hover:text-foreground">{t.topic}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-subtle">
              {showWhere && (
                <span>
                  {domainShort(t.domain)} · {t.difficulty}
                </span>
              )}
              {trend === "stuck" ? (
                <StatusChip tone="hot">stuck</StatusChip>
              ) : trend === "improving" ? (
                <StatusChip>improving</StatusChip>
              ) : null}
              <span>{pending && starting === key ? "preparing…" : trendNote(t, trend)}</span>
            </span>
          </span>
          <Sparkline scores={t.history} hot={trend === "stuck"} label={`scores: ${t.history.join(", ")}`} />
          <span className="text-right text-[14px] font-medium tabular-nums">{scoreText(t)}</span>
          <ChevronRight className="size-4 text-subtle group-hover:text-foreground" strokeWidth={1.75} />
        </button>
        {trend === "stuck" && last && (
          <Link
            href={answerHref(last.session_id, last.question_index ?? null)}
            className="mx-2 mb-2.5 flex items-start gap-2.5 rounded-[12px] border border-brand/35 bg-brand/10 px-3 py-2.5 text-[13px] leading-relaxed transition-colors hover:bg-brand/15 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <BookOpen className="mt-[2px] size-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
            <span>
              practising again won&apos;t fix a blind spot. <b className="font-medium">read your last answer next to the model answer</b>{" "}
              first, then retry.
            </span>
          </Link>
        )}
      </li>
    );
  };

  // One block per domain; its levels sit behind a small switch.
  const byDomain = new Map<Domain, Map<Difficulty, TopicMastery[]>>();
  for (const t of topics) {
    const levels = byDomain.get(t.domain) ?? new Map<Difficulty, TopicMastery[]>();
    levels.set(t.difficulty, [...(levels.get(t.difficulty) ?? []), t]);
    byDomain.set(t.domain, levels);
  }
  const domains = [...byDomain.keys()].sort(
    (a, b) => DOMAINS.findIndex((d) => d.value === a) - DOMAINS.findIndex((d) => d.value === b),
  );

  /** The level shown for a domain: the one picked, else the one practised most recently. */
  const levelFor = (domain: Domain, levels: Map<Difficulty, TopicMastery[]>): Difficulty => {
    const picked = level[domain];
    if (picked && levels.has(picked)) return picked;
    let latest: TopicMastery | undefined;
    for (const list of levels.values())
      for (const t of list) if (!latest || t.lastPracticed > latest.lastPracticed) latest = t;
    return latest!.difficulty;
  };

  const filtered = weakAll
    .filter((t) => filter !== "all" && topicTrend(t) === filter)
    .sort((a, b) => a.recentAverage - b.recentAverage);

  return (
    <Card>
      <CardHead label="weak topics">which way each is going</CardHead>

      <div role="tablist" aria-label="filter topics" className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={f === filter}
            onClick={() => setFilter(f)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-brand",
              f === filter ? "border-brand/60 bg-brand/15 text-foreground" : "border-line text-subtle hover:text-foreground",
            )}
          >
            {f}
            <span className={cn("tabular-nums", f === filter ? "text-brand" : "")}>{counts[f]}</span>
          </button>
        ))}
      </div>

      {error && starting && (
        <p role="alert" className="mt-2 text-[13px] text-brand">
          {error}
        </p>
      )}

      {filter !== "all" ? (
        filtered.length ? (
          <ul className="-mx-2 mt-3">{filtered.map((t) => row(t, true))}</ul>
        ) : (
          <p className="mt-4 text-[14px] text-foreground/70">no {filter} topics right now.</p>
        )
      ) : (
        <ul>
          {domains.map((domain) => {
            const levels = byDomain.get(domain)!;
            const difficulty = levelFor(domain, levels);
            const list = levels.get(difficulty)!;
            const key = `${domain}|${difficulty}`;
            const available = DIFFICULTIES.filter((d) => levels.has(d));
            const unsolved = unsolvedQuestionIds(attempts, domain, difficulty).length;
            const weak = list.filter((t) => !t.mastered).sort((a, b) => a.recentAverage - b.recentAverage);
            const mastered = list.filter((t) => t.mastered);
            return (
              <li key={domain} className="mt-[18px] border-t border-line pt-[18px]">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[16px] font-medium">{domainShort(domain)}</h3>
                  {unsolved > 0 && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => practiseUnsolved(key, domain, difficulty)}
                      className="h-8 shrink-0 rounded-full border border-brand/60 px-3.5 text-[13px] text-foreground tabular-nums transition-colors hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-50"
                    >
                      {pending && starting === key ? "preparing…" : `practise ${Math.min(unsolved, PRACTICE_COUNT)} unsolved`}
                    </button>
                  )}
                </div>

                {available.length > 1 ? (
                  <div role="tablist" aria-label={`${domainShort(domain)} level`} className="mt-2.5 flex flex-wrap gap-1.5">
                    {available.map((d) => {
                      const selected = d === difficulty;
                      const weakCount = levels.get(d)!.filter((t) => !t.mastered).length;
                      return (
                        <button
                          key={d}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setLevel((prev) => ({ ...prev, [domain]: d }))}
                          className={cn(
                            "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-brand",
                            selected ? "border-brand/60 bg-brand/15 text-foreground" : "border-line text-subtle hover:text-foreground",
                          )}
                        >
                          {d}
                          <span
                            aria-label={`${weakCount} weak`}
                            className={cn("tabular-nums", weakCount === 0 ? "text-subtle" : selected ? "text-brand" : "")}
                          >
                            {weakCount === 0 ? <Check className="size-3" strokeWidth={2.25} /> : weakCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="mt-0.5 text-[13px] text-subtle">{difficulty}</p>
                )}

                {weak.length > 0 ? (
                  <ul className="-mx-2 mt-2">
                    {(expanded.has(key) ? weak : weak.slice(0, MAX_WEAK)).map((t) => row(t, false))}
                    {weak.length > MAX_WEAK && (
                      <li>
                        <button
                          type="button"
                          onClick={() => toggleIn(setExpanded, key)}
                          className="px-2 pt-1 text-[13px] text-brand hover:brightness-110"
                        >
                          {expanded.has(key) ? "show less" : `+${weak.length - MAX_WEAK} more`}
                        </button>
                      </li>
                    )}
                  </ul>
                ) : (
                  <p className="mt-2.5 text-[14px] text-foreground/70">
                    {difficulty === "hard" ? "no weak topics at this level. nice work." : "no weak topics here. try a harder level."}
                  </p>
                )}
                {mastered.length > 0 && (
                  <div className="mt-2.5">
                    <button
                      type="button"
                      aria-expanded={showMastered.has(key)}
                      onClick={() => toggleIn(setShowMastered, key)}
                      className="inline-flex items-center gap-1.5 text-[13px] text-subtle tabular-nums hover:text-foreground"
                    >
                      <Check className="size-3.5 text-brand" strokeWidth={2.25} />
                      {mastered.length} mastered
                      <ChevronRight
                        className={cn("size-3.5 transition-transform", showMastered.has(key) && "rotate-90")}
                        strokeWidth={1.75}
                      />
                    </button>
                    {showMastered.has(key) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {mastered.map((t) => (
                          <span key={t.topic} className="rounded-full border border-brand/50 px-2.5 py-0.5 text-[12px] text-foreground/85">
                            {t.topic}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-[13px] text-subtle">
        mastered: your last {ADAPTIVE.masteryWindow} answers average {ADAPTIVE.masteryScore}/10. stuck: {INSIGHTS.stuckAttempts}+
        tries without gaining {INSIGHTS.stuckGain} points.
      </p>
    </Card>
  );
}
