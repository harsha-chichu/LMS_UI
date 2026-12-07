"use client";

import { Check } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";
import { Card, CardHead } from "@/components/common/Layout";
import { Arc } from "@/components/profile/parts";
import { buzz } from "@/lib/haptics";
import { readSeen, settle, writeSeen } from "@/lib/milestone-seen";
import { milestones } from "@/lib/stats";
import { cn } from "@/lib/utils";

/**
 * The latest milestone reached on each ladder, and how far along the next one is.
 *
 * A milestone reached since this browser last showed them is celebrated once:
 * its honey rises and, for the first of them, a bee flies a loop round it
 * (.ms-fill / .ms-bee in globals.css). Rules:
 * - Fresh badges are marked before paint (layout effect) and held empty, so
 *   none shows full and then drains. Badges that aren't fresh stay full.
 * - Nothing plays or is recorded until `ready` (every count loaded), so a
 *   count still loading can't look like a new milestone; and not until the
 *   card is at least 40% on screen.
 * - At play time the record is re-read and merged, and not written back if it
 *   was cleared meanwhile (signed out in another tab).
 * - Marks come off when the animation ends or is cancelled (the route hidden:
 *   cacheComponents keeps it mounted), so returning never replays it. A data
 *   refresh mid-play leaves a playing badge alone.
 * - Under reduced motion nothing is marked; reached ones are just recorded.
 * - Phones that can give a short buzz as it plays (haptics.ts).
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
  const beeFlown = useRef(false);
  const doneSig = items
    .filter((m) => m.done)
    .map((m) => m.key)
    .join(" ");

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !userId) return;
    const keys = doneSig ? doneSig.split(" ") : [];
    const seen = readSeen(userId);
    const { fresh, write } = settle(keys, seen);
    if (fresh.length === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (ready && write) writeSeen(userId, write);
      return;
    }

    const marked = fresh.flatMap((key) => list.querySelector<HTMLElement>(`[data-key="${key}"]`) ?? []);
    const beeItem = beeFlown.current ? undefined : marked[0];
    const unmark = (item: HTMLElement) => {
      delete item.dataset.fresh;
      delete item.dataset.freshBee;
      delete item.dataset.play;
    };
    marked.forEach((item) => (item.dataset.fresh = ""));
    if (beeItem) beeItem.dataset.freshBee = "";
    if (!ready) return () => marked.forEach(unmark); // held empty until the counts settle

    let played = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // The first callback always arrives, whatever the threshold: check the ratio too.
        if (!entry.isIntersecting || entry.intersectionRatio < 0.4) return;
        observer.disconnect();
        played = true;
        const now = readSeen(userId);
        const merged = seen !== null && now === null ? null : settle(keys, now).write;
        if (merged) writeSeen(userId, merged);
        if (beeItem) beeFlown.current = true;
        buzz();
        for (const item of marked) {
          item.dataset.play = "";
          const done = () => unmark(item);
          // The honey ends last for every item but the bee's, whose loop ends later.
          const last = item.querySelector(item === beeItem ? ".ms-bee" : ".ms-fill");
          last?.addEventListener("animationend", done, { once: true });
          last?.addEventListener("animationcancel", done, { once: true });
        }
      },
      { threshold: [0, 0.4] },
    );
    observer.observe(list);

    return () => {
      observer.disconnect();
      if (!played) marked.forEach(unmark);
    };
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
export function HoneyBadge({ size = 42 }: { size?: number }) {
  const cell = "hex absolute inset-x-0 top-1/2 -translate-y-1/2";
  const height = { height: Math.round(size * 0.88) };
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <span aria-hidden className={cn(cell, "bg-brand/15")} style={height} />
      <span aria-hidden className={cell} style={height}>
        <span className="ms-fill absolute inset-0 bg-brand" />
      </span>
      <Check
        className="relative text-primary-foreground"
        style={{ width: size * 0.38, height: size * 0.38 }}
        strokeWidth={2.5}
        aria-hidden
      />
      <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 size-0">
        <span className="ms-bee absolute top-0 left-0">
          <Bee className="w-4" />
        </span>
      </span>
    </span>
  );
}
