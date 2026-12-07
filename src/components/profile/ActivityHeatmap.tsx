"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { COMB_GRID, COMB_LEVELS, CombHex, combCellClass, combStyle } from "@/components/brand/Comb";
import { Card, CardHead } from "@/components/common/Layout";
import { domainShort } from "@/lib/constants";
import { readToday, todayFresh, writeToday } from "@/lib/comb-seen";
import { dayKey } from "@/lib/dates";
import { activityFromSessions, heatmap, longestStreak } from "@/lib/stats";
import { cn } from "@/lib/utils";
import type { SessionConfig } from "@/types";

interface DaySession {
  id: string;
  total: number;
  completed_at: string;
  config: SessionConfig;
}

const plural = (n: number) => `${n} session${n === 1 ? "" : "s"}`;
const dayLabel = (key: string) =>
  new Date(`${key}T00:00:00`).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }).toLowerCase();

/**
 * Six months of sessions per day, drawn as honeycomb. Tap a day to list its sessions; today is open to start with.
 *
 * With `userId` (your own heatmap, not a friend's), today's cell is alive:
 * while it's empty a faint honey glow breathes in it, and once it has filled
 * since this browser last showed it, it plays once: honey rises in for the
 * day's first session, a pulse for another (.comb-today-* in globals.css).
 * Same rules as Milestones: marked before paint and held empty, played when
 * the card is 40% on screen, recorded at play time (comb-seen.ts), marks off
 * when the animation ends or is cancelled. Under reduced motion it's only recorded.
 */
export function ActivityHeatmap({
  sessions,
  reportHref,
  userId,
}: {
  sessions: DaySession[];
  reportHref: (id: string) => string;
  userId?: string;
}) {
  const activity = useMemo(() => activityFromSessions(sessions), [sessions]);
  const { columns, months, total } = heatmap(activity);
  const longest = longestStreak(activity);

  const today = dayKey(new Date());
  const todayCount = activity[today] ?? 0;
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;
  const onDay = sessions.filter((s) => dayKey(new Date(s.completed_at)) === selected);
  const gridRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid || !userId) return;
    const record = { day: today, count: todayCount };
    const stored = readToday(userId);
    const fresh = todayFresh(stored, today, todayCount);
    const cell = grid.querySelector<HTMLElement>("[data-today]");
    if (!fresh || !cell || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (stored?.day !== today || stored.count !== todayCount) writeToday(userId, record);
      return;
    }

    cell.dataset.fresh = fresh;
    const unmark = () => {
      delete cell.dataset.fresh;
      delete cell.dataset.play;
    };
    let played = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // The first callback always arrives, whatever the threshold: check the ratio too.
        if (!entry.isIntersecting || entry.intersectionRatio < 0.4) return;
        observer.disconnect();
        played = true;
        writeToday(userId, record);
        cell.dataset.play = "";
        const last = cell.querySelector(fresh === "first" ? ".comb-today-rise" : ".comb-today-glow");
        last?.addEventListener("animationend", unmark, { once: true });
        last?.addEventListener("animationcancel", unmark, { once: true });
      },
      { threshold: [0, 0.4] },
    );
    observer.observe(grid);
    return () => {
      observer.disconnect();
      if (!played) unmark();
    };
  }, [userId, today, todayCount]);

  return (
    <Card>
      <CardHead label="activity">{plural(total)} in the last 6 months</CardHead>

      <div className="mt-4" style={{ "--cols": columns.length } as React.CSSProperties}>
        <div className="grid grid-cols-[repeat(var(--cols),minmax(0,1fr))] text-[10px] text-subtle md:text-[11px]">
          {months.map((m) => (
            <span key={`${m.col}-${m.label}`} style={{ gridColumnStart: m.col + 1 }} className="col-span-3 leading-none">
              {m.label}
            </span>
          ))}
        </div>
        <div
          ref={gridRef}
          className={cn("mt-2", COMB_GRID)}
          style={combStyle(columns.length)}
          role="group"
          aria-label={`${plural(total)} in the last 6 months, by day`}
        >
          {columns.flatMap((col, w) =>
            col.map((cell, d) =>
              cell ? (
                <button
                  key={cell.key}
                  type="button"
                  data-today={userId && cell.key === today ? "" : undefined}
                  data-today-empty={userId && cell.key === today && cell.count === 0 ? "" : undefined}
                  aria-pressed={cell.key === selected}
                  aria-label={`${dayLabel(cell.key)}, ${plural(cell.count)}`}
                  title={`${dayLabel(cell.key)}: ${plural(cell.count)}`}
                  onClick={() => setPicked(cell.key)}
                  className={cn("group outline-hidden", combCellClass(w))}
                >
                  <CombHex level={cell.level} interactive today={Boolean(userId) && cell.key === today} />
                </button>
              ) : (
                <span key={`empty-${w}-${d}`} className={combCellClass(w)} />
              ),
            ),
          )}
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between text-[12px] text-subtle">
        <span className="tabular-nums">
          longest streak · {longest} day{longest === 1 ? "" : "s"}
        </span>
        <span className="flex items-center gap-1.5">
          less
          {COMB_LEVELS.map((c) => (
            <span key={c} className={cn("hex h-2.5 w-3", c)} />
          ))}
          more
        </span>
      </div>

      <div className="mt-3.5 rounded-[14px] bg-surface-2 px-3.5 py-3" aria-live="polite">
        <div className="flex items-baseline justify-between gap-3 text-[13px]">
          <p className="font-medium">
            {dayLabel(selected)}
            {selected === today && " · today"}
          </p>
          <p className="text-subtle tabular-nums">{onDay.length ? plural(onDay.length) : "no sessions"}</p>
        </div>
        {onDay.length > 0 && (
          <ul className="-mx-1.5 mt-1.5 -mb-1">
            {onDay.map((s) => (
              <li key={s.id}>
                <Link
                  href={reportHref(s.id)}
                  className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-[14px] text-foreground/85 transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {domainShort(s.config.domain)} · {s.config.difficulty}
                  </span>
                  <span className="font-medium text-foreground tabular-nums">{s.total}</span>
                  <ChevronRight className="size-3.5 shrink-0 text-subtle" strokeWidth={1.75} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
