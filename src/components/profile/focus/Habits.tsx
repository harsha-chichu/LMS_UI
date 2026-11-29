"use client";

import Link from "next/link";
import { ChevronDown, Lightbulb } from "lucide-react";
import { useState } from "react";
import { Card, CardHead } from "@/components/common/Layout";
import { answerHref, StatusChip } from "@/components/profile/focus/shared";
import { Bar } from "@/components/profile/parts";
import type { Habit, HabitStatus } from "@/lib/insights";
import { cn } from "@/lib/utils";

const TONE: Record<HabitStatus, "hot" | "plain" | "done"> = {
  "not moving": "hot",
  new: "plain",
  "getting better": "plain",
  fixed: "done",
};

/** The weaknesses the evaluator keeps pointing out, whatever the question. Tap one to see why. */
export function Habits({ habits }: { habits: Habit[] }) {
  const [open, setOpen] = useState<string | null>(habits[0]?.category ?? null);
  if (!habits.length) return null;

  return (
    <Card>
      <CardHead label="your habits">across all topics</CardHead>
      <p className="mt-1.5 text-[13px] leading-relaxed text-subtle">
        what the evaluator keeps pointing out, whatever the question. tap one to see why.
      </p>
      <ul className="mt-2">
        {habits.map((h) => {
          const expanded = open === h.category;
          const quote = h.evidence[0];
          return (
            <li key={h.category} className="border-t border-line first:border-t-0">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : h.category)}
                className="grid w-full gap-2 py-3 text-left focus-visible:outline-2 focus-visible:outline-brand"
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="text-[15px] font-medium">{h.label}</span>
                  <span className="flex items-center gap-2">
                    <StatusChip tone={TONE[h.status]}>{h.status}</StatusChip>
                    <ChevronDown
                      className={cn("size-4 text-subtle transition-transform", expanded && "rotate-180")}
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </span>
                </span>
                {h.status !== "fixed" && (
                  <span className="flex items-center gap-3">
                    <Bar
                      fraction={h.count / Math.max(1, h.of)}
                      color={h.status === "not moving" ? "var(--brand)" : "var(--brand-deep)"}
                      className="h-1.5 flex-1"
                    />
                    <span className="text-[13px] text-subtle tabular-nums">
                      {h.count} of {h.of}
                    </span>
                  </span>
                )}
              </button>
              {expanded && (
                <div className="grid gap-2.5 pb-4">
                  {quote && (
                    <Link
                      href={answerHref(quote.sessionId, quote.questionIndex)}
                      className="block rounded-[12px] bg-surface-2 px-3.5 py-3 transition-colors hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      <span className="block text-[12px] text-subtle">
                        {h.status === "fixed" ? "last seen" : "the evaluator said"}
                        {quote.questionText ? ` · ${quote.questionText}` : ""}
                      </span>
                      <span className="mt-1 block text-[14px] leading-relaxed text-foreground/90">“{quote.text}”</span>
                    </Link>
                  )}
                  <p className="flex gap-2 text-[14px] leading-relaxed">
                    <Lightbulb className="mt-[3px] size-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
                    <span>
                      {h.status === "fixed" ? "gone from your last few sessions. keep it up: " : ""}
                      {h.tip}
                    </span>
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
