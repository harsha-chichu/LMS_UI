"use client";

import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";

/** A flight after the first waits for this long with no one moving the pointer, scrolling or typing. */
const IDLE_MS = 20_000;
/** At most this many flights per page: the first on arrival, then the idle ones. */
const MAX_FLIGHTS = 3;

/**
 * Wraps a logo. A bee flies in from the page and settles into the logo's
 * hexagon (its `data-hex` mark), which gives one small pulse (.bee-arrival in
 * globals.css). It flies once when the page opens, then at most twice more,
 * each only after IDLE_MS of nobody moving the pointer, scrolling or typing.
 * Once someone clicks, taps or presses a key, it stops for good: it shouldn't
 * pull eyes away from a page being used. It only flies while the tab is
 * visible and the logo is on screen, and never under reduced motion. Nothing
 * shows until the effect starts it, so the page can stay static.
 */
export function BeeArrival({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const beeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const bee = beeRef.current;
    const pulse = bee?.querySelector(".bee-arrival-pulse");
    if (!wrap || !bee || !pulse) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const land = () => delete bee.dataset.fly;
    pulse.addEventListener("animationend", land);
    pulse.addEventListener("animationcancel", land);

    /** Returns whether the bee flew. */
    const fly = () => {
      const hex = wrap.querySelector("[data-hex]");
      if (!hex || document.hidden) return false;
      const mark = hex.getBoundingClientRect();
      if (mark.bottom < 0 || mark.top > innerHeight) return false; // logo scrolled away: skip this one
      // Measured every flight, so a resize or a late font can't leave it landing beside the hexagon.
      const box = wrap.getBoundingClientRect();
      bee.style.left = `${mark.left - box.left + mark.width / 2}px`;
      bee.style.top = `${mark.top - box.top + mark.height / 2}px`;
      land();
      void bee.offsetWidth; // restart the animations from the top
      bee.dataset.fly = "";
      return true;
    };

    let flights = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let lastActive = performance.now();
    const markActive = () => {
      lastActive = performance.now();
    };
    // Checks back when the idle wait would be up; a skipped flight (tab hidden, logo away) doesn't count.
    const waitForIdle = () => {
      if (cancelled || flights >= MAX_FLIGHTS) return;
      const idle = performance.now() - lastActive;
      if (idle >= IDLE_MS) {
        if (fly()) flights++;
        markActive();
      }
      timer = setTimeout(waitForIdle, Math.max(1000, IDLE_MS - (performance.now() - lastActive)));
    };
    // Someone is using the page: no more flights.
    const passive = { passive: true, capture: true } as const;
    function stop() {
      cancelled = true;
      clearTimeout(timer);
      removeEventListener("pointermove", markActive, passive);
      removeEventListener("scroll", markActive, passive);
      removeEventListener("pointerdown", stop, passive);
      removeEventListener("touchstart", stop, passive);
      removeEventListener("keydown", stop, passive);
    }
    addEventListener("pointermove", markActive, passive);
    addEventListener("scroll", markActive, passive);
    addEventListener("pointerdown", stop, passive);
    addEventListener("touchstart", stop, passive);
    addEventListener("keydown", stop, passive);

    // The first flight waits for the web font, so the wordmark has its final width.
    document.fonts.ready.then(() => {
      if (cancelled) return;
      if (fly()) flights++;
      markActive();
      waitForIdle();
    });

    return () => {
      stop();
      pulse.removeEventListener("animationend", land);
      pulse.removeEventListener("animationcancel", land);
      land();
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative flex">
      {children}
      <div ref={beeRef} aria-hidden className="bee-arrival pointer-events-none absolute size-0">
        <svg viewBox="0 0 24 24" className="bee-arrival-pulse absolute top-0 left-0 size-4 overflow-visible">
          <path d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8Z" fill="none" stroke="var(--brand)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <div className="bee-arrival-path absolute top-0 left-0">
          <Bee className="w-5" />
        </div>
      </div>
    </div>
  );
}
