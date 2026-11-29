"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, Lightbulb } from "lucide-react";
import { answerHref, usePracticeStart } from "@/components/profile/focus/shared";
import { domainShort } from "@/lib/constants";
import type { TopGap as Gap } from "@/lib/insights";

/**
 * The one thing to work on, said plainly: what the gap is, how often it shows
 * up, the answers it cost points on, how to fix it (with a link to the model
 * answer), and a button to practise it. Until there are habits, the weakest topic.
 */
export function TopGap({ gap }: { gap: Gap }) {
  const { startOn, pending, starting, error } = usePracticeStart();

  if (gap.kind === "topic") {
    const t = gap.topic;
    return (
      <section className="rounded-[18px] border border-brand/35 bg-brand/10 p-5">
        <p className="text-[12px] font-semibold tracking-[0.06em] text-brand uppercase">weakest right now</p>
        <h2 className="mt-2 text-[24px] leading-tight font-semibold tracking-tight">{t.topic}</h2>
        <p className="mt-1 text-[14px] text-foreground/85 tabular-nums">
          {domainShort(t.domain)} · {t.difficulty} · {t.answered === 0 ? "skipped so far" : `${t.recentAverage.toFixed(1)}/10 lately`}
        </p>
        <p className="mt-3 text-[14px] leading-relaxed text-foreground/75">
          after a few more answers, this will also say <em>why</em>: the habits that cost you points.
        </p>
        <PractiseButton
          className="mt-4"
          pending={pending && starting === "gap"}
          disabled={pending}
          onClick={() => startOn("gap", t.domain, t.difficulty, [t.topic])}
        />
        {error && starting === "gap" && (
          <p role="alert" className="mt-2 text-[13px] text-brand">
            {error}
          </p>
        )}
      </section>
    );
  }

  const h = gap.habit;
  const seen = h.recent.filter(Boolean).length;
  const first = h.evidence[0];

  return (
    <section className="rounded-[18px] border border-brand/35 bg-brand/10 p-5">
      <p className="text-[12px] font-semibold tracking-[0.06em] text-brand uppercase">your #1 gap</p>
      <h2 className="mt-2 text-[26px] leading-tight font-semibold tracking-tight">{h.headline}</h2>

      <div className="mt-4">
        <div className="flex gap-1.5" role="img" aria-label={`seen in ${seen} of your last ${h.recent.length} answers`}>
          {[...h.recent].reverse().map((hit, i) => (
            <span key={i} className={hit ? "h-2 flex-1 rounded-full bg-brand" : "h-2 flex-1 rounded-full bg-brand/20"} />
          ))}
        </div>
        <p className="mt-2 text-[13px] text-foreground/85 tabular-nums">
          seen in <b className="font-semibold text-foreground">{seen} of your last {h.recent.length}</b> answers · {h.count} of{" "}
          {h.of} overall
        </p>
      </div>

      {h.evidence.length > 0 && (
        <div className="mt-4">
          <p className="text-[12px] text-foreground/70">where it cost you</p>
          <ul className="mt-1.5 grid gap-1.5">
            {h.evidence.map((e) => (
              <li key={`${e.sessionId}:${e.questionIndex}`}>
                <Link
                  href={answerHref(e.sessionId, e.questionIndex)}
                  className="group flex min-h-11 items-center gap-3 rounded-[12px] bg-background/40 px-3 py-2 text-[14px] transition-colors hover:bg-background/70 focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1">{e.questionText ?? "an answer"}</span>
                    <span className="mt-0.5 line-clamp-2 block text-[12px] text-foreground/70">“{e.text}”</span>
                  </span>
                  {e.score != null && <span className="text-brand tabular-nums">{Number(e.score).toFixed(1)}</span>}
                  <ChevronRight className="size-4 shrink-0 text-subtle group-hover:text-foreground" strokeWidth={1.75} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 rounded-[12px] bg-background/60 p-3.5">
        <p className="text-[12px] text-foreground/70">how to fix it</p>
        <p className="mt-1 flex gap-2 text-[14px] leading-relaxed">
          <Lightbulb className="mt-[3px] size-4 shrink-0 text-brand" strokeWidth={1.75} aria-hidden />
          <span>{h.tip}</span>
        </p>
        {first && (
          <Link
            href={answerHref(first.sessionId, first.questionIndex)}
            className="mt-2 inline-block pl-6 text-[13px] text-brand underline-offset-2 hover:underline"
          >
            see it done in the model answer
          </Link>
        )}
      </div>

      <PractiseButton
        className="mt-4"
        label={`practise this in ${domainShort(h.domain)}`}
        pending={pending && starting === "gap"}
        disabled={pending}
        onClick={() => startOn("gap", h.domain, h.difficulty, h.topics)}
      />
      {error && starting === "gap" && (
        <p role="alert" className="mt-2 text-[13px] text-brand">
          {error}
        </p>
      )}
    </section>
  );
}

function PractiseButton({
  label = "practise it",
  pending,
  disabled,
  onClick,
  className,
}: {
  label?: string;
  pending: boolean;
  disabled: boolean;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[15px] font-medium text-primary-foreground transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60 ${className ?? ""}`}
    >
      {pending ? (
        "preparing…"
      ) : (
        <>
          {label} <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
        </>
      )}
    </button>
  );
}
