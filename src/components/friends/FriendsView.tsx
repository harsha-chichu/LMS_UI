"use client";

import { Check, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Bee, LostBee, QueenCrown, RestingBee } from "@/components/brand/Bee";
import { QueenBee } from "@/components/brand/QueenBee";
import { AppColumn, BackHeader, Section, SectionLabel } from "@/components/common/Layout";
import { Avatar, StreakCount } from "@/components/common/UserBits";
import { Chip, PersonRow } from "@/components/friends/parts";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import {
  refreshFriends,
  removeFriend,
  respondFriendRequest,
  searchUsers,
  sendFriendRequest,
  useFriendRequests,
  useFriendsOverview,
  useProfile,
} from "@/lib/data";
import { personStats } from "@/lib/stats";
import { cn } from "@/lib/utils";
import type { FriendRelation, UserSearchResult } from "@/types";
import Link from "next/link";

export function FriendsView() {
  return (
    <AppColumn className="pb-12">
      <BackHeader title="friends" href="/setup" />
      <FindFriends />
      <Requests />
      <Leaderboard />
      <SentRequests />
    </AppColumn>
  );
}

// ---- search ----

const MIN_QUERY = 3;

function FindFriends() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ term: string; items: UserSearchResult[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const term = query.trim();

  useEffect(() => {
    if (term.length < MIN_QUERY) return;
    let live = true;
    const t = setTimeout(() => {
      searchUsers(term).then(
        (items) => {
          if (!live) return;
          setFailed(false);
          setResults({ term, items });
        },
        () => live && setFailed(true),
      );
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [term]);

  const shown = term.length >= MIN_QUERY && results?.term === term ? results.items : null;

  const setRelation = (id: string, relation: FriendRelation) =>
    setResults((r) => r && { ...r, items: r.items.map((p) => (p.id === id ? { ...p, relation } : p)) });

  return (
    <Section className="border-t-0 pt-4">
      <SectionLabel>find friends</SectionLabel>
      <label className="relative mt-3 block">
        <span className="sr-only">search by name or email</span>
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="name or exact email"
          autoComplete="off"
          className="h-11 w-full rounded-xl bg-surface-2 pr-4 pl-10 text-[15px] outline-none placeholder:text-subtle focus:ring-2 focus:ring-brand"
        />
      </label>

      {term.length > 0 && term.length < MIN_QUERY && (
        <p className="mt-3 text-[13px] text-subtle">type at least {MIN_QUERY} characters.</p>
      )}
      {failed && term.length >= MIN_QUERY && (
        <p role="alert" className="mt-3 text-[13px] text-brand">
          couldn&apos;t search right now — try again.
        </p>
      )}
      {shown && shown.length === 0 && (
        <p className="mt-3 text-[14px] text-foreground/70">no one found. try their full email address.</p>
      )}
      {shown && shown.length > 0 && (
        <ul className="mt-2">
          {shown.map((p) => (
            <PersonRow key={p.id} name={p.name} avatarUrl={p.avatar_url} href={p.relation === "friends" ? `/friends/${p.id}` : undefined}>
              <RelationAction person={p} onChange={(r) => setRelation(p.id, r)} />
            </PersonRow>
          ))}
        </ul>
      )}
    </Section>
  );
}

function RelationAction({ person, onChange }: { person: UserSearchResult; onChange: (r: FriendRelation) => void }) {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<FriendRelation>) => {
    setBusy(true);
    try {
      onChange(await fn());
    } catch {
      // Leave the row as it was; the lists refresh on the next visit.
    }
    setBusy(false);
  };

  switch (person.relation) {
    case "friends":
      return (
        <span className="inline-flex items-center gap-1.5 text-[14px] text-subtle">
          <Check className="size-4 text-brand" strokeWidth={2} />
          friends
        </span>
      );
    case "outgoing":
      return (
        <Chip
          tone="muted"
          disabled={busy}
          aria-label={`cancel request to ${person.name}`}
          onClick={() => run(async () => (await removeFriend(person.id), "none"))}
        >
          requested
        </Chip>
      );
    case "incoming":
      return (
        <Chip disabled={busy} onClick={() => run(async () => (await respondFriendRequest(person.id, true), "friends"))}>
          accept
        </Chip>
      );
    default:
      return (
        <Chip disabled={busy} onClick={() => run(() => sendFriendRequest(person.id))}>
          add
        </Chip>
      );
  }
}

// ---- requests ----

function Requests() {
  const { data } = useFriendRequests();
  // Requests just accepted: their row shows the two of you joining up before the lists refresh.
  const [joined, setJoined] = useState<string[]>([]);
  const incoming = data?.filter((r) => r.direction === "incoming") ?? [];
  if (incoming.length === 0) return null;

  return (
    <Section>
      <SectionLabel>requests</SectionLabel>
      <ul className="mt-1">
        {incoming.map((r) =>
          joined.includes(r.id) ? (
            <JoinedRow key={r.id} name={r.name} avatarUrl={r.avatar_url} />
          ) : (
            <PersonRow key={r.id} name={r.name} avatarUrl={r.avatar_url} detail="wants to be friends">
              <IncomingActions id={r.id} onAccepted={() => setJoined((ids) => [...ids, r.id])} />
            </PersonRow>
          ),
        )}
      </ul>
    </Section>
  );
}

/** How long a just-accepted row stays to show the bee's flight (shorter when it doesn't fly). */
const JOIN_MS = 1900;
const JOIN_STILL_MS = 1300;

/**
 * A request just accepted: their avatar, a bee flying across to yours, and
 * "you're in each other's hive" (.hive-join in globals.css). The lists refresh
 * once it has played, which takes the row away. Under reduced motion the bee
 * waits in the middle and the row goes sooner.
 */
function JoinedRow({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const { data: me } = useProfile();
  const still = useReducedMotion();
  useEffect(() => {
    const t = setTimeout(() => void refreshFriends().catch(() => {}), still ? JOIN_STILL_MS : JOIN_MS);
    return () => clearTimeout(t);
  }, [still]);

  return (
    <li role="status" className="flex items-center gap-3 border-b border-line py-3.5 last:border-b-0">
      <span aria-hidden className="flex shrink-0 items-center">
        <Avatar name={name || "?"} src={avatarUrl} size={36} />
        <span className="relative h-9 w-11">
          <span className="hive-join absolute top-0 left-0">
            <Bee className="w-4" />
          </span>
        </span>
        <Avatar name={me?.name ?? "you"} src={me?.avatarUrl} size={36} />
      </span>
      <span className="min-w-0 text-[14px] leading-snug text-foreground/85">
        you and {name || "them"} are in each other&apos;s hive
      </span>
    </li>
  );
}

function IncomingActions({ id, onAccepted }: { id: string; onAccepted: () => void }) {
  const [busy, setBusy] = useState(false);
  const respond = async (accept: boolean) => {
    setBusy(true);
    try {
      // An accept refreshes the lists itself, after its row has shown the two of you joining.
      await respondFriendRequest(id, accept, { refresh: !accept });
      if (accept) onAccepted();
    } catch {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => respond(false)}
        className="text-[14px] text-subtle hover:text-foreground disabled:opacity-50"
      >
        decline
      </button>
      <Chip disabled={busy} onClick={() => respond(true)}>
        accept
      </Chip>
    </div>
  );
}

function SentRequests() {
  const { data } = useFriendRequests();
  const outgoing = data?.filter((r) => r.direction === "outgoing") ?? [];
  if (outgoing.length === 0) return null;

  return (
    <Section>
      <SectionLabel>sent requests</SectionLabel>
      <ul className="mt-1">
        {outgoing.map((r) => (
          <PersonRow key={r.id} name={r.name} avatarUrl={r.avatar_url} detail="waiting for them to accept">
            <Chip tone="muted" onClick={() => void removeFriend(r.id).catch(() => {})}>
              cancel
            </Chip>
          </PersonRow>
        ))}
      </ul>
    </Section>
  );
}

// ---- leaderboard ----

function Leaderboard() {
  const { data, error } = useFriendsOverview();
  if (error && !data) {
    return (
      <Section>
        <SectionLabel>your hive</SectionLabel>
        <div className="mt-4 flex items-center gap-4">
          <LostBee />
          <p className="text-[15px] text-foreground/70">friends aren&apos;t available right now.</p>
        </div>
      </Section>
    );
  }
  if (!data) return null;

  const rows = data
    .map((p) => ({ ...p, stats: personStats(p.sessions) }))
    .sort(
      (a, b) =>
        b.stats.thisWeek - a.stats.thisWeek ||
        (b.stats.average ?? -1) - (a.stats.average ?? -1) ||
        Number(b.is_me) - Number(a.is_me),
    );
  const hasFriends = rows.some((r) => !r.is_me);

  return (
    <Section>
      <div className="flex items-baseline justify-between">
        <SectionLabel>your hive</SectionLabel>
        {hasFriends && <span className="text-[12px] text-subtle">ranked by this week</span>}
      </div>
      {!hasFriends ? (
        <div className="mt-4 flex items-center gap-4">
          <RestingBee />
          <p className="text-[15px] text-foreground/70">your hive is just you for now. add friends to compare progress — only friends can see it.</p>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-[20px_1fr_48px_44px_44px] items-center gap-x-3 pb-2 text-[12px] text-subtle">
            <span />
            <span />
            <span className="text-right">week</span>
            <span className="text-right">avg</span>
            <span className="text-right">streak</span>
          </div>
          <ol>
            {rows.map((r, i) => (
              <li key={r.id} className="border-t border-line">
                <Link
                  href={r.is_me ? "/profile" : `/friends/${r.id}`}
                  className="grid grid-cols-[20px_1fr_48px_44px_44px] items-center gap-x-3 py-3.5 hover:text-foreground/80"
                >
                  <span className={cn("text-[13px] tabular-nums", i === 0 ? "text-brand" : "text-subtle")}>{i + 1}</span>
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="relative shrink-0">
                      <Avatar name={r.name || "?"} src={r.avatar_url} size={32} />
                      {i === 0 && r.stats.thisWeek > 0 && (
                        <QueenCrown className="absolute -top-[9px] -left-[7px] w-[17px] -rotate-[24deg]" />
                      )}
                    </span>
                    <span className={cn("truncate text-[16px]", r.is_me && "text-brand")}>{r.is_me ? "you" : r.name}</span>
                    {i === 0 && r.stats.thisWeek > 0 && <QueenBee />}
                  </span>
                  <span className="text-right text-[15px] tabular-nums">{r.stats.thisWeek}</span>
                  <span className="text-right text-[15px] tabular-nums">{r.stats.average ?? "–"}</span>
                  <span className="flex justify-end">
                    <StreakCount days={r.stats.streak} />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </Section>
  );
}
