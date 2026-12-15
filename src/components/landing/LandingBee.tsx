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
 * The landing page's bee. It rests just after the "bee prepared." tagline
 * (`data-hero-perch`) and trails the pointer lazily anywhere on the page.
 * While a `[data-bee-land]` element (the "try for free" buttons) is hovered or
 * focused it flies over to land on it. When the pointer leaves the window it
 * goes home if the tagline is on screen, and otherwise hovers where it is.
 *
 * It's fixed to the viewport, so it works out targets from client coordinates
 * and never needs to know the scroll position. The one exception: while it is
 * home, scrolling re-pins it to the tagline so it scrolls away with it.
 *
 * Desktop and fine pointers only, and never under reduced motion. Nothing
 * renders on the server. The frame loop runs only while the bee is moving and
 * stops while the tab is hidden.
 */
export function LandingBee() {
  const enabled = useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);
  return enabled ? <Flight /> : null;
}

/** How far it closes on its target each frame: lazy when trailing the pointer, quicker going somewhere to land. */
const TRAIL = 0.07;
const DASH = 0.11;
/** Where it hovers relative to the pointer: up and to the left, so it never sits under the cursor. */
const OFFSET = { x: -30, y: -22 };
/** After the pointer leaves the window, how long before it flies home. */
const HOME_AFTER_MS = 900;

type Mode = "home" | "trail" | "land" | "hover";

function Flight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bee = ref.current;
    const body = bee?.querySelector<HTMLElement>(".landing-bee-body");
    const perch = document.querySelector("[data-hero-perch]");
    if (!bee || !body || !perch) return;

    let mode: Mode = "home";
    let pointer = { x: 0, y: 0 };
    let pos = { x: 0, y: 0 };
    let facing = -1; // at home it looks back along the tagline
    let frame = 0;
    let homeTimer: ReturnType<typeof setTimeout> | undefined;
    let landingOn: Element | null = null;
    let pointerSeen = false;

    // Standing on the baseline just after the tagline's full stop, like the logo's hexagon after the name.
    const home = () => {
      const rects = perch.getClientRects();
      const last = rects[rects.length - 1] ?? perch.getBoundingClientRect();
      return { x: last.right + 12, y: last.bottom - last.height * 0.16 };
    };
    const homeOnScreen = () => {
      const { y } = home();
      return y > 0 && y < innerHeight;
    };
    const target = () => {
      if (mode === "trail") return { x: pointer.x + OFFSET.x, y: pointer.y + OFFSET.y };
      if (mode === "land" && landingOn) {
        const b = landingOn.getBoundingClientRect();
        return { x: b.right - b.width * 0.26, y: b.top + 3 };
      }
      if (mode === "hover") return pos;
      return home();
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
      if (Math.hypot(dx, dy) < 0.6) {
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
      if (!frame && !document.hidden) frame = requestAnimationFrame(step);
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
      pointer = { x: e.clientX, y: e.clientY };
      pointerSeen = true;
      if (mode !== "land") go("trail");
    };
    // The pointer left the window: home if the tagline is in view, else stay put.
    const onLeaveWindow = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      clearTimeout(homeTimer);
      homeTimer = setTimeout(() => mode !== "land" && go(homeOnScreen() ? "home" : "hover"), HOME_AFTER_MS);
    };
    // A landing spot is hovered or focused: fly to it. Leaving goes back to trailing.
    const landTarget = (e: Event) => (e.target instanceof Element ? e.target.closest("[data-bee-land]") : null);
    const onEnter = (e: Event) => {
      const spot = landTarget(e);
      if (!spot) return;
      clearTimeout(homeTimer);
      landingOn = spot;
      go("land");
    };
    const onExit = (e: Event) => {
      const spot = landTarget(e);
      if (!spot || spot !== landingOn) return;
      // Still inside it (moving between its children): keep landing.
      const next = (e as FocusEvent | PointerEvent).relatedTarget;
      if (next instanceof Node && spot.contains(next)) return;
      landingOn = null;
      // Keyboard users have no pointer to follow, so it goes home (or stays) instead.
      go(pointerSeen ? "trail" : homeOnScreen() ? "home" : "hover");
    };
    // At home it rides along with the tagline, and on a button with the button;
    // anywhere else it stays where it is in the window, next to the pointer.
    const onScroll = () => {
      if (mode !== "home" && mode !== "land") return;
      if (frame) return; // still flying there: the next frame aims at the new spot
      pos = target();
      draw(0);
    };
    const onVisibility = () => (document.hidden ? sleep() : wake());

    let cancelled = false;
    // Start at home once the web font has set the tagline's final width.
    document.fonts.ready.then(() => {
      if (cancelled) return;
      pos = target();
      draw(0);
      bee.dataset.resting = "";
      bee.dataset.ready = "";
      addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mouseout", onLeaveWindow);
      document.addEventListener("pointerover", onEnter);
      document.addEventListener("pointerout", onExit);
      document.addEventListener("focusin", onEnter);
      document.addEventListener("focusout", onExit);
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", wake);
      document.addEventListener("visibilitychange", onVisibility);
    });

    return () => {
      cancelled = true;
      sleep();
      clearTimeout(homeTimer);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseout", onLeaveWindow);
      document.removeEventListener("pointerover", onEnter);
      document.removeEventListener("pointerout", onExit);
      document.removeEventListener("focusin", onEnter);
      document.removeEventListener("focusout", onExit);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", wake);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="landing-bee pointer-events-none fixed top-0 left-0 z-40">
      {/* The anchor puts the bee's feet on the point it's flying to. */}
      <div className="-translate-x-1/2 -translate-y-full">
        <div className="landing-bee-body">
          <div className="landing-bee-bob">
            <Bee className="w-[26px]" />
          </div>
        </div>
      </div>
    </div>
  );
}
