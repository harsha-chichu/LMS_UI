"use client";

import { useState } from "react";
import { Card, CardHead } from "@/components/common/Layout";
import { Bar } from "@/components/profile/parts";
import { domainShort } from "@/lib/constants";
import { skillDomains, skillProfile } from "@/lib/insights";
import type { Attempt } from "@/lib/mastery";
import { cn } from "@/lib/utils";
import type { Domain } from "@/types";

/**
 * Average score on each part of the rubric, per domain. Topics say what you're
 * weak at; this says why: strong on the content, weak on the reasoning, say.
 */
export function SkillProfile({ attempts }: { attempts: Attempt[] }) {
  const domains = skillDomains(attempts);
  const [picked, setPicked] = useState<Domain | null>(null);
  const domain = picked && domains.includes(picked) ? picked : domains[0];
  const profile = domain ? skillProfile(attempts, domain) : null;
  if (!profile) return null;

  const best = [...profile.rows].sort((a, b) => b.average - a.average)[0];
  const weakest = profile.rows.find((r) => r.name === profile.weakest);

  return (
    <Card>
      <CardHead label="skill profile">
        out of 10 · last {profile.answers} answers
      </CardHead>
      {domains.length > 1 && (
        <div role="tablist" aria-label="domain" className="mt-3 flex flex-wrap gap-1.5">
          {domains.map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={d === domain}
              onClick={() => setPicked(d)}
              className={cn(
                "h-8 rounded-full border px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-brand",
                d === domain ? "border-brand/60 bg-brand/15 text-foreground" : "border-line text-subtle hover:text-foreground",
              )}
            >
              {domainShort(d)}
            </button>
          ))}
        </div>
      )}
      <dl className="mt-4 space-y-3.5">
        {profile.rows.map((r) => {
          const low = r.name === profile.weakest;
          return (
            <div key={r.name} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 gap-y-1.5 text-[14px]">
              <dt className={cn(low && "font-medium text-brand")}>{r.name}</dt>
              <dd className={cn("font-medium tabular-nums", low && "text-brand")}>{r.average.toFixed(1)}</dd>
              <dd className="col-span-2" aria-hidden>
                <Bar fraction={r.average / 10} color={low ? "var(--brand)" : "var(--brand-deep)"} className="h-1.5" />
              </dd>
            </div>
          );
        })}
      </dl>
      {weakest && best && best.name !== weakest.name && (
        <p className="mt-4 border-t border-line pt-3.5 text-[14px] leading-relaxed text-foreground/85">
          your answers score {best.average.toFixed(1)} on <b className="font-medium text-foreground">{best.name}</b> but{" "}
          {weakest.average.toFixed(1)} on <b className="font-medium text-foreground">{weakest.name}</b>. that&apos;s where your
          points go.
        </p>
      )}
    </Card>
  );
}
