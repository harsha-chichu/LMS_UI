import { Lightbulb } from "lucide-react";
import { Card, CardHead } from "@/components/common/Layout";
import { Bar } from "@/components/profile/parts";
import type { DeliverySummary } from "@/lib/insights";
import { cn } from "@/lib/utils";

const SCORES = [
  ["grammar", "grammar"],
  ["pronunciation", "pronunciation"],
  ["clarity", "clarity"],
  ["fluency", "fluency"],
] as const;

function tipFor(d: DeliverySummary): string | null {
  if ((d.fillersPerMin ?? 0) >= 3)
    return "when you feel an “um” coming, pause instead. a second of silence sounds more confident than a filler.";
  if ((d.pauses ?? 0) >= 4) return "long pauses usually come while you pick an approach. say your plan in one sentence first.";
  if (d.wpm !== null && d.wpm > 170) return "you speak quickly. slow down on the key point so it lands.";
  if (d.wpm !== null && d.wpm < 110) return "you speak slowly. outline your answer first so you don't stop to think mid-sentence.";
  return null;
}

/** What you say vs how you say it, from your voice sessions. Hidden without any. */
export function Delivery({ summary: d }: { summary: DeliverySummary | null }) {
  if (!d) return null;
  const scores = SCORES.flatMap(([key, label]) => (d[key] == null ? [] : [{ label, value: d[key]! }]));
  const lowest = scores.length > 1 ? [...scores].sort((a, b) => a.value - b.value)[0].label : null;
  const contentGap = d.content != null && d.delivery != null ? d.content <= d.delivery : null;
  const maxTrend = Math.max(1, ...d.fillerTrend);
  const tip = tipFor(d);

  return (
    <Card>
      <CardHead label="how you say it">
        {d.sessions} voice session{d.sessions === 1 ? "" : "s"}
      </CardHead>

      {contentGap !== null && (
        <>
          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <Tile label="content" value={d.content!} hot={contentGap} />
            <Tile label="delivery" value={d.delivery!} hot={!contentGap} />
          </div>
          <p className="mt-2.5 text-[14px] leading-relaxed text-foreground/85">
            {contentGap
              ? "what you say costs you more than how you say it. work on the content first."
              : "your content is ahead of your delivery. the habits below are worth fixing."}
          </p>
        </>
      )}

      {d.fillersPerMin != null && (
        <div className="mt-4 border-t border-line pt-4">
          <p className="text-[13px] text-subtle">filler words per minute</p>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-[32px] font-semibold tracking-tight tabular-nums">{d.fillersPerMin.toFixed(1)}</span>
            {d.fillersPerMinBefore != null && (
              <span className="text-[14px] text-foreground/85 tabular-nums">
                {d.fillersPerMin < d.fillersPerMinBefore ? "down" : d.fillersPerMin > d.fillersPerMinBefore ? "up" : "same as"}{" "}
                {d.fillersPerMin !== d.fillersPerMinBefore && "from "}
                {d.fillersPerMinBefore.toFixed(1)}
              </span>
            )}
          </div>
          {d.fillerTrend.length > 1 && (
            <div
              className="mt-3 flex h-14 items-end gap-1.5"
              role="img"
              aria-label={`fillers per minute, oldest to newest: ${d.fillerTrend.join(", ")}`}
            >
              {d.fillerTrend.map((v, i) => (
                <span
                  key={i}
                  className={cn("flex-1 rounded-t-[5px] rounded-b-[2px]", i === d.fillerTrend.length - 1 ? "bg-brand" : "bg-brand/25")}
                  style={{ height: `${Math.max(8, (v / maxTrend) * 100)}%` }}
                />
              ))}
            </div>
          )}
          {d.topFillers.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {d.topFillers.map((f) => (
                <span key={f.word} className="rounded-full bg-surface-2 px-2.5 py-1 text-[13px]">
                  {f.word} <span className="text-subtle tabular-nums">× {f.count}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {scores.length > 0 && (
        <dl className="mt-4 space-y-3 border-t border-line pt-4">
          {scores.map((s) => {
            const low = s.label === lowest;
            return (
              <div key={s.label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 text-[14px]">
                <dt className={cn(low && "font-medium text-brand")}>{s.label}</dt>
                <dd className={cn("font-medium tabular-nums", low && "text-brand")}>{s.value.toFixed(1)}</dd>
                <dd className="col-span-2" aria-hidden>
                  <Bar fraction={s.value / 10} color={low ? "var(--brand)" : "var(--brand-deep)"} className="h-1.5" />
                </dd>
              </div>
            );
          })}
        </dl>
      )}

      {d.wpm != null && (
        <p className="mt-4 flex items-baseline justify-between border-t border-line pt-3.5 text-[14px]">
          <span className="text-subtle">speaking pace</span>
          <span className="tabular-nums">
            <b className="font-medium">{Math.round(d.wpm)} wpm</b>
            <span className="text-subtle"> · aim for about 140</span>
          </span>
        </p>
      )}

      {tip && (
        <p className="mt-3.5 flex gap-2 text-[14px] leading-relaxed">
          <Lightbulb className="mt-[3px] size-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
          <span>{tip}</span>
        </p>
      )}
    </Card>
  );
}

function Tile({ label, value, hot }: { label: string; value: number; hot: boolean }) {
  return (
    <div className={cn("rounded-[14px] p-3.5", hot ? "border border-brand/35 bg-brand/10" : "bg-surface-2")}>
      <p className={cn("text-[28px] leading-none font-semibold tabular-nums", hot && "text-brand")}>{value.toFixed(1)}</p>
      <p className="mt-1.5 text-[13px] text-foreground/85">{label}</p>
      {hot && <p className="text-[12px] text-subtle">your bigger gap</p>}
    </div>
  );
}
