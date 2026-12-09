"use client";

import { useEffect } from "react";
import { HiveCluster } from "@/components/brand/HiveBackdrop";
import { CORNERS, type HiveCorner, type Honey } from "@/components/brand/hive-layout";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useHiveSessions } from "@/lib/data";
import { HIVE_MOMENT_TTL_MS, clearHiveMoment, useHiveMoment } from "@/lib/hive-moment";
import { type HiveCellSession, hiveWeeks, newestSlot, nextSlot } from "@/lib/hive-week";

const honeyIn = (corner: HiveCorner, sessions: HiveCellSession[]): Honey[] =>
  sessions.map((s, i) => ({ cell: corner.slots[i], level: 1, sealed: s.sealed }));

/**
 * The hive backdrop on signed-in pages, with honey that means something: the
 * top corner holds this week (Sunday to Saturday, like the heatmap), one full
 * cell per session, wax-sealed at HONEY_SCORE or more, and its bee tends the
 * cell the next session will fill. The bottom corner (desktop only) keeps
 * last week's honey, so a new week starting empty doesn't wipe it away.
 *
 * When a report opens just after its session (the hive moment, set by
 * ReportBody), that session's cell plays it: the bee comes straight in, the
 * honey rises from empty and, at HONEY_SCORE or more, the bee seals it. Under
 * reduced motion the cell is simply full.
 *
 * Until the sessions load there's no honey; it fades in when they do. See
 * HiveBackdrop for the drawing and where the hive is shown.
 */
export function YourHive() {
  const { data } = useHiveSessions();
  const moment = useHiveMoment();
  const reduced = useReducedMotion();
  const [top, bottom] = CORNERS;

  // Only computed once sessions are here, which is never on the server: the date stays client-side.
  const weeks = data ? hiveWeeks(data, new Date()) : { thisWeek: [], lastWeek: [] };
  const momentSlot = moment ? weeks.thisWeek.findIndex((s) => s.id === moment.sessionId) : -1;
  const playing = moment && !reduced && momentSlot >= 0;

  // A moment that can't play is dropped: at once under reduced motion, otherwise once it's too old to play
  // (its session never turned up in this week's honey, or the hive wasn't on screen).
  useEffect(() => {
    if (!moment || playing) return;
    if (reduced) {
      clearHiveMoment();
      return;
    }
    const timer = setTimeout(clearHiveMoment, Math.max(0, HIVE_MOMENT_TTL_MS - (Date.now() - moment.at)));
    return () => clearTimeout(timer);
  }, [moment, playing, reduced]);

  return (
    <div
      aria-hidden
      className="hive-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      data-moment={playing ? "" : undefined}
    >
      <HiveCluster
        corner={top}
        honey={honeyIn(top, weeks.thisWeek)}
        visit={top.slots[nextSlot(weeks.thisWeek.length)]}
        moment={playing ? { cell: top.slots[momentSlot], sealed: weeks.thisWeek[momentSlot].sealed } : undefined}
        onMomentEnd={clearHiveMoment}
        fadeIn
      />
      <HiveCluster
        corner={bottom}
        honey={honeyIn(bottom, weeks.lastWeek)}
        visit={bottom.slots[newestSlot(weeks.lastWeek.length)]}
        fadeIn
      />
    </div>
  );
}
