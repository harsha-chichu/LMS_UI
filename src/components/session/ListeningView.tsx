"use client";

import { Check, Keyboard, Mic, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";
import { useElapsed } from "@/hooks/useElapsed";
import type { LevelListener } from "@/hooks/useRecorder";
import { formatClock } from "@/lib/dates";

// Hysteresis for the bee: lift off above BUZZ_ON (about where speech starts), settle below BUZZ_OFF after a short quiet.
const BUZZ_ON = 0.12;
const BUZZ_OFF = 0.06;
const SETTLE_MS = 300;

/**
 * Full-screen voice capture: live transcript, cancel (✕) and done (✓), which opens the transcript for review.
 *
 * With `subscribeLevel`, the mic reacts to the voice: a glow that grows with
 * the input level, rings that pulse only while someone is speaking, and a bee
 * on the mic that takes off and buzzes while they talk and settles when they
 * stop (.voice in globals.css). The level is written straight onto the element
 * as `--level`, so nothing re-renders per frame. Until a level arrives (or if
 * it never does) the rings just pulse. Under reduced motion only the glow's
 * brightness follows the voice.
 */
export function ListeningView({
  prompt,
  transcript,
  startedAt,
  error,
  notice,
  onCancel,
  onSubmit,
  onTypeInstead,
  subscribeLevel,
}: {
  prompt: string;
  transcript: string;
  startedAt: number;
  error: string | null;
  notice: string | null;
  onCancel: () => void;
  onSubmit: () => void;
  onTypeInstead: () => void;
  subscribeLevel?: (listener: LevelListener) => () => void;
}) {
  const elapsed = useElapsed(startedAt);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const voiceRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = voiceRef.current;
    if (!el || !subscribeLevel) return;
    let buzzing = false;
    let quietSince: number | null = null;
    const unsubscribe = subscribeLevel((level, now) => {
      el.dataset.metered = "";
      el.style.setProperty("--level", level.toFixed(3));
      if (level > BUZZ_ON) {
        quietSince = null;
        if (!buzzing) {
          buzzing = true;
          el.dataset.buzz = "";
        }
      } else if (buzzing && level < BUZZ_OFF) {
        quietSince ??= now;
        if (now - quietSince > SETTLE_MS) {
          buzzing = false;
          delete el.dataset.buzz;
        }
      } else {
        quietSince = null;
      }
    });
    return () => {
      unsubscribe();
      delete el.dataset.metered;
      delete el.dataset.buzz;
    };
  }, [subscribeLevel]);

  // Keep the newest words in view as the transcript grows.
  useEffect(() => {
    const el = transcriptRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [transcript]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Recording your answer"
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      <div className="mx-auto flex min-h-0 w-full max-w-[520px] flex-1 flex-col px-5 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] md:px-0">
        <p className="shrink-0 text-center text-[14px] text-subtle tabular-nums">
          {error ? "stopped" : "listening"} · {formatClock(elapsed)}
        </p>
        <p className="mx-auto mt-4 max-w-[440px] shrink-0 text-center text-[14px] leading-relaxed text-foreground/75 md:text-[15px]">
          {prompt}
        </p>

        <div className="flex flex-1 shrink-0 items-center justify-center py-[min(2.5rem,4dvh)]">
          <div ref={voiceRef} className="voice relative flex size-[min(190px,24dvh)] items-center justify-center">
            {!error && (
              <span aria-hidden className="voice-rings absolute inset-0">
                <span className="absolute inset-0 rounded-full border border-brand/25 animate-ring-pulse" />
                <span className="absolute inset-0 rounded-full border border-brand/25 animate-ring-pulse [animation-delay:1.2s]" />
              </span>
            )}
            <span aria-hidden className="absolute inset-[8%] rounded-full border border-brand/20" />
            {!error && <span aria-hidden className="voice-glow absolute inset-[16%] rounded-full bg-brand blur-xl" />}
            <span className="relative flex size-[min(128px,16dvh)] items-center justify-center rounded-full bg-bubble ring-1 ring-brand/80 ring-offset-4 ring-offset-background">
              <Mic className="size-8 text-brand" strokeWidth={1.75} />
            </span>
            {!error && (
              // Perched on the mic's rim, up and to the right (45°: radius × 0.707).
              <span
                aria-hidden
                className="pointer-events-none absolute size-0"
                style={{ left: "calc(50% + min(64px, 8dvh) * 0.707)", top: "calc(50% - min(64px, 8dvh) * 0.707)" }}
              >
                <span className="voice-bee absolute -top-[17px] -left-[11px]">
                  <span className="voice-hover block">
                    <Bee className="w-[26px]" />
                  </span>
                </span>
              </span>
            )}
          </div>
        </div>

        <div ref={transcriptRef} aria-live="polite" className="max-h-[36dvh] min-h-0 overflow-y-auto">
          {error ? (
            <p className="text-[16px] text-brand">{error}</p>
          ) : transcript ? (
            <p className="text-[19px] leading-[1.45] font-medium md:text-[22px]">
              {transcript}
              <span aria-hidden className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[3px] bg-brand animate-caret" />
            </p>
          ) : (
            <p className="text-[17px] text-subtle">start speaking — your words will appear here.</p>
          )}
          {notice && !error && <p className="mt-3 text-[14px] text-brand">{notice}</p>}
        </div>

        <div className="mt-6 flex shrink-0 items-center justify-center gap-6 md:mt-8">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Discard answer"
            className="inline-flex size-[60px] items-center justify-center rounded-full bg-surface-2 text-foreground transition-colors hover:bg-surface-3 focus-visible:outline-2 focus-visible:outline-brand"
          >
            <X className="size-6" strokeWidth={1.75} />
          </button>
          {error ? (
            <button
              type="button"
              onClick={onTypeInstead}
              aria-label="Type instead"
              className="inline-flex size-[60px] items-center justify-center rounded-full bg-brand text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <Keyboard className="size-6" strokeWidth={1.75} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onSubmit}
              aria-label="Review answer"
              className="inline-flex size-[60px] items-center justify-center rounded-full bg-brand text-primary-foreground hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <Check className="size-6" strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
