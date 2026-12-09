import { useSyncExternalStore } from "react";

/**
 * A session just finished, for the hive to celebrate: the report that opens
 * fresh (ReportView) sets it, and YourHive plays it in the session's cell
 * (honey rising in, a wax seal at HONEY_SCORE or more), then clears it.
 * Whether it's sealed comes from the hive's own sessions, so it can be set as
 * soon as the report knows it's fresh, before its data loads: that way the
 * session's cell is never shown full first. In memory only: a reload never
 * replays it.
 */
export interface HiveMoment {
  sessionId: string;
  /** When it was set (ms since epoch): a moment left waiting too long is dropped, not played late. */
  at: number;
}

/** A moment not picked up within this long (say the hive wasn't on screen) is dropped. */
export const HIVE_MOMENT_TTL_MS = 15_000;

let current: HiveMoment | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((notify) => notify());

/** Celebrate a session in the hive. Setting the same session again changes nothing. */
export function celebrateInHive(sessionId: string, now = Date.now()) {
  if (current?.sessionId === sessionId) return;
  current = { sessionId, at: now };
  emit();
}

export function clearHiveMoment() {
  if (!current) return;
  current = null;
  emit();
}

export function readHiveMoment() {
  return current;
}

export function subscribeHiveMoment(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

/** The moment waiting to play, if any. Null on the server. */
export function useHiveMoment() {
  return useSyncExternalStore(subscribeHiveMoment, readHiveMoment, () => null);
}
