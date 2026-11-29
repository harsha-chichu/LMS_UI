"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { useSpeechSupported } from "@/hooks/useSpeechRecognition";
import { useStartSession } from "@/hooks/useStartSession";
import { MAX_TOPICS } from "@/lib/constants";
import { useProfile } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { Difficulty, Domain } from "@/types";

/**
 * Starting practice from the focus tab, with the user's usual mode and length.
 * `starting` says which button was pressed, so only that one shows "preparing…".
 */
export function usePracticeStart() {
  const { data: profile } = useProfile();
  const speechSupported = useSpeechSupported();
  const { start, practise, pending, error } = useStartSession();
  const [starting, setStarting] = useState<string | null>(null);
  const mode = speechSupported ? (profile?.preferences.mode ?? "voice") : "text";
  const count = profile?.preferences.count ?? 5;

  return {
    pending,
    error,
    starting,
    /** A session on these topics at this level. */
    startOn(key: string, domain: Domain, difficulty: Difficulty, topics: string[]) {
      setStarting(key);
      start({ domain, difficulty, count, mode, topics: topics.slice(0, MAX_TOPICS) });
    },
    /** The questions tried at this level but not solved yet. */
    practiseUnsolved(key: string, domain: Domain, difficulty: Difficulty) {
      setStarting(key);
      practise(domain, difficulty, mode);
    },
  };
}

/** Where an answer lives: its report, opened at the question when we know which. */
export const answerHref = (sessionId: string, questionIndex: number | null) =>
  `/report/${sessionId}${questionIndex == null ? "" : `#q${questionIndex + 1}`}`;

/** A small rounded label: `hot` for what needs work, `done` for what's fixed or mastered. */
export function StatusChip({ tone = "plain", children }: { tone?: "hot" | "plain" | "done"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] whitespace-nowrap",
        tone === "hot" && "border border-brand/60 text-brand",
        tone === "plain" && "border border-foreground/20 text-foreground/80",
        tone === "done" && "bg-brand font-medium text-primary-foreground",
      )}
    >
      {tone === "done" && <Check className="size-3" strokeWidth={3} aria-hidden />}
      {children}
    </span>
  );
}

/** A tiny line of scores (0–10), oldest first, ending in a dot. */
export function Sparkline({
  scores,
  hot,
  label,
  width = 56,
  height = 22,
}: {
  scores: number[];
  hot?: boolean;
  label: string;
  width?: number;
  height?: number;
}) {
  const pad = 3;
  const x = (i: number) => (scores.length > 1 ? pad + (i * (width - pad * 2)) / (scores.length - 1) : width / 2);
  const y = (s: number) => height - pad - (Math.min(10, Math.max(0, s)) / 10) * (height - pad * 2);
  const points = scores.map((s, i) => `${x(i).toFixed(1)},${y(s).toFixed(1)}`).join(" ");
  const color = hot ? "var(--brand)" : "color-mix(in oklch, var(--foreground) 75%, transparent)";
  const last = scores.length - 1;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label} className="shrink-0">
      {scores.length > 1 && (
        <polyline points={points} fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {last >= 0 && <circle cx={x(last)} cy={y(scores[last])} r={2.5} fill={color} />}
    </svg>
  );
}
