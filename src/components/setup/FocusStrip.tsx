"use client";

import { MAX_TOPICS, domainShort } from "@/lib/constants";
import type { TopGap } from "@/lib/insights";
import type { Difficulty, Domain } from "@/types";

/** What a focus session is aimed at: the domain, level and topics of the user's #1 gap. */
export interface FocusTarget {
  title: string;
  domain: Domain;
  difficulty: Difficulty;
  topics: string[];
}

export function focusTarget(gap: TopGap | null): FocusTarget | null {
  if (!gap) return null;
  if (gap.kind === "topic") {
    const t = gap.topic;
    return { title: t.topic, domain: t.domain, difficulty: t.difficulty, topics: [t.topic] };
  }
  const h = gap.habit;
  return { title: h.label, domain: h.domain, difficulty: h.difficulty, topics: h.topics.slice(0, MAX_TOPICS) };
}

/**
 * The user's #1 gap, at the top of setup, with a switch that aims the session
 * at it: its domain, level and the topics where it shows up.
 */
export function FocusStrip({ target, on, onToggle }: { target: FocusTarget; on: boolean; onToggle: () => void }) {
  return (
    <section className="mt-6 rounded-[18px] border border-brand/35 bg-brand/10 p-4 md:mt-8 md:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-brand uppercase">your focus</p>
          <p className="mt-1 text-[18px] leading-snug font-semibold">{target.title}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="aim this session at my focus"
          onClick={onToggle}
          className={`relative mt-1 h-8 w-[52px] shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${on ? "bg-brand" : "bg-surface-3"}`}
        >
          <span
            className={`absolute top-[3px] left-[3px] size-[26px] rounded-full bg-white transition-transform ${on ? "translate-x-5" : ""}`}
          />
        </button>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-foreground/85">
        {on
          ? `this session: ${domainShort(target.domain)} · ${target.difficulty}${
              target.topics.length ? ` · ${target.topics.join(", ")}` : ""
            }.`
          : "turn on to aim this session at it."}
      </p>
    </section>
  );
}
