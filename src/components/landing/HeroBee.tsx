"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Bee } from "@/components/brand/Bee";

/** Desktops with a mouse, and only for people who haven't asked for less motion. */
const QUERY = "(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)";

const subscribe = (onChange: () => void) => {
  const query = matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/**
 * The landing hero's bee. It rests just after the "bee prepared." tagline
 * (`data-hero-perch`), trails the pointer lazily while it's over the hero,
 * and flies to land on the main button (`data-hero-cta`) while that's hovered
 * or focused; leaving the hero sends it home. Place it inside the hero
 * section, which must be positioned.
 *
 * Desktop and fine pointers only, and never under reduced motion; nothing
 * renders on the server. The frame loop runs only while the bee is moving and
 * stops when the hero is off screen or the tab is hidden.
 */
export function HeroBee() {
  const enabled = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
  return enabled ? <Flight /> : null;
}

/** How far it closes on its target each frame: lazy when trailing the pointer, quicker going somewhere to land. */
const TRAIL = 0.07;
const DASH = 0.11;
/** Where it hovers relative to the pointer: up and to the left, so it never sits under the cursor. */
const OFFSET = { x: -30, y: -22 };
/** After the pointer leaves the hero, how long before it flies home. */
const HOME_AFTER_MS = 900;

type Mode = "home" | "trail" | "button";

function Flight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bee = ref.current;
    const body = bee?.querySelector<HTMLElement>(".hero-bee-body");
    const hero = bee?.parentElement;
    const perch = hero?.querySelector("[data-hero-perch]");
    const button = hero?.querySelector("[data-hero-cta]");
    if (!bee || !body || !hero || !perch) return;

    let mode: Mode = "home";
    let pointer = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let facing = -1; // at home it looks back along the tagline
    let frame = 0;
    let onScreen = true;
    let homeTimer: ReturnType<typeof setTimeout> | undefined;

    // Everything is measured live in the hero's own coordinates, so scrolling and resizing need no bookkeeping.
    const local = (x: number, y: number) => {
      const box = hero.getBoundingClientRect();
      return { x: x - box.left, y: y - box.top };
    };
    const target = () => {
      if (mode === "trail") return { x: pointer.x + OFFSET.x, y: pointer.y + OFFSET.y };
      if (mode === "button" && button) {
        const b = button.getBoundingClientRect();
        return local(b.right - b.width * 0.26, b.top + 3);
      }
      // Standing on the baseline just after the tagline's full stop, like the logo's hexagon after the name.
      const rects = perch.getClientRects();
      const last = rects[rects.length - 1] ?? perch.getBoundingClientRect();
      return local(last.right + 12, last.bottom - last.height * 0.16);
    };

    const draw = (tilt: number) => {
      bee.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      body.style.transform = `scaleX(${facing}) rotate(${tilt}deg)`;
    };

    const step = () => {
      const t = target();
      const dx = t.x - pos.x;
      const dy = t.y - pos.y;
      const ease = mode === "trail" ? TRAIL : DASH;
      pos = { x: pos.x + dx * ease, y: pos.y + dy * ease };
      if (Math.abs(dx) > 8) facing = dx > 0 ? 1 : -1;
      const settled = Math.hypot(dx, dy) < 0.6;
      if (settled) {
        if (mode === "home") facing = -1;
        frame = 0;
        draw(0);
        // Resting wings and a gentle bob once it has landed somewhere.
        if (mode !== "trail") bee.dataset.resting = "";
        return;
      }
      delete bee.dataset.resting;
      draw(Math.max(-22, Math.min(22, dy * ease * 5)));
      frame = requestAnimationFrame(step);
    };
    const wake = () => {
      if (!frame && onScreen && !document.hidden) frame = requestAnimationFrame(step);
    };
    const sleep = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const go = (next: Mode) => {
      mode = next;
      wake();
    };

    const onMove = (e: PointerEvent) => {
      clearTimeout(homeTimer);
      pointer = local(e.clientX, e.clientY);
      if (mode !== "button") go("trail");
    };
    const onLeave = () => {
      clearTimeout(homeTimer);
      homeTimer = setTimeout(() => mode !== "button" && go("home"), HOME_AFTER_MS);
    };
    const toButton = () => go("button");
    const offButton = () => go(hero.matches(":hover") ? "trail" : "home");
    const onVisibility = () => (document.hidden ? sleep() : wake());
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake();
      else sleep();
    });

    let cancelled = false;
    // Start at home once the web font has set the tagline's final width.
    document.fonts.ready.then(() => {
      if (cancelled) return;
      pos = target();
      draw(0);
      bee.dataset.resting = "";
      bee.dataset.ready = "";
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", onLeave);
      button?.addEventListener("pointerenter", toButton);
      button?.addEventListener("focus", toButton);
      button?.addEventListener("pointerleave", offButton);
      button?.addEventListener("blur", offButton);
      addEventListener("resize", wake);
      document.addEventListener("visibilitychange", onVisibility);
      observer.observe(hero);
    });

    return () => {
      cancelled = true;
      sleep();
      clearTimeout(homeTimer);
      observer.disconnect();
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      button?.removeEventListener("pointerenter", toButton);
      button?.removeEventListener("focus", toButton);
      button?.removeEventListener("pointerleave", offButton);
      button?.removeEventListener("blur", offButton);
      removeEventListener("resize", wake);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="hero-bee pointer-events-none absolute top-0 left-0 z-10">
      {/* The anchor puts the bee's feet on the point it's flying to. */}
      <div className="-translate-x-1/2 -translate-y-full">
        <div className="hero-bee-body">
          <div className="hero-bee-bob">
            <Bee className="w-[26px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
