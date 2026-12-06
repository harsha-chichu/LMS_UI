"use client";

import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";
import { Card, CardHead } from "@/components/common/Layout";
import { Arc } from "@/components/profile/parts";
import { newlyReached, readSeen, writeSeen } from "@/lib/milestone-seen";
import { milestones } from "@/lib/stats";
import { cn } from "@/lib/utils";

/**
 * The latest milestone reached on each ladder, and how far along the next one is.
 * A milestone reached since this browser last showed them fills with honey and,
 * for the first of them, a bee flies a loop round it (.ms-fill / .ms-bee in
 * globals.css). That waits for `ready` (every count loaded) and a `userId`, so
 * a count still loading can't look like a new milestone.
 */
export function Milestones(props: {
  sessions: number;
  solved: number;
  streak: number;
  best: number;
  userId?: string;
  ready?: boolean;
}) {
  const { userId, ready = true } = props;
  const { items, reached } = milestones(props);
  const listRef = useRef<HTMLUListElement>(null);
  const doneSig = items
    .filter((m) => m.done)
    .map((m) => m.key)
    .join(" ");

  useEffect(() => {
    const list = listRef.current;
    if (!list || !ready || !userId) return;
    const keys = doneSig ? doneSig.split(" ") : [];
    const seen = readSeen(userId);
    const fresh = newlyReached(keys, seen);
    if (seen === null || fresh.length > 0) writeSeen(userId, [...new Set([...(seen ?? []), ...keys])]);
    fresh.forEach((key, i) => {
      const item = list.querySelector<HTMLElement>(`[data-key="${key}"]`);
      if (!item) return;
      item.dataset.fresh = "";
      if (i === 0) item.dataset.freshBee = "";
    });
  }, [doneSig, ready, userId]);

  return (
    <Card>
      <CardHead label="milestones">{reached === 0 ? "none reached yet" : `${reached} reached`}</CardHead>
      <ul ref={listRef} className="mt-4 grid grid-cols-2 gap-x-3.5 gap-y-4">
        {items.map((m) => (
          <li key={m.key} data-key={m.key} className="flex min-w-0 items-center gap-3">
            {m.done ? (
              <HoneyBadge />
            ) : (
              <Arc size={42} stroke={3.5} fraction={m.progress} color="var(--brand-deep)">
                <span className="text-[11px] text-subtle tabular-nums">{Math.floor(m.progress * 100)}%</span>
              </Arc>
            )}
            <span className="min-w-0">
              <span className={cn("block text-[14px] leading-snug", m.done ? "font-medium" : "text-foreground/85")}>{m.label}</span>
              <span className="block truncate text-[12px] text-subtle tabular-nums">{m.detail}</span>
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** A comb cell full of honey with a check in it. The honey rises when its item is marked fresh. */
function HoneyBadge() {
  const cell = "hex absolute inset-x-0 top-1/2 h-[37px] -translate-y-1/2";
  return (
    <span className="relative inline-flex size-[42px] shrink-0 items-center justify-center">
      <span aria-hidden className={cn(cell, "bg-brand/15")} />
      <span aria-hidden className={cell}>
        <span className="ms-fill absolute inset-0 bg-brand" />
      </span>
      <Check className="relative size-4 text-primary-foreground" strokeWidth={2.5} aria-hidden />
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 size-0">
        <span className="ms-bee absolute top-0 left-0">
          <Bee className="w-4" />
        </span>
      </span>
    </span>
  );
}
