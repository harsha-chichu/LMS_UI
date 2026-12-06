"use client";

import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";

/** One flight takes about 2.4s; this leaves a calm pause before the next. */
const LOOP_MS = 12_000;

/**
 * Wraps a logo. A bee flies in from the page and settles into the logo's
 * hexagon (its `data-hex` mark), which gives one small pulse (.bee-arrival in
 * globals.css); then again every LOOP_MS. It only flies while the tab is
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

    const fly = () => {
      const hex = wrap.querySelector("[data-hex]");
      if (!hex || document.hidden) return;
      const mark = hex.getBoundingClientRect();
      if (mark.bottom < 0 || mark.top > innerHeight) return; // logo scrolled away: skip this one
      // Measured every flight, so a resize or a late font can't leave it landing beside the hexagon.
      const box = wrap.getBoundingClientRect();
      bee.style.left = `${mark.left - box.left + mark.width / 2}px`;
      bee.style.top = `${mark.top - box.top + mark.height / 2}px`;
      land();
      void bee.offsetWidth; // restart the animations from the top
      bee.dataset.fly = "";
    };

    let timer: ReturnType<typeof setInterval> | undefined;
    let cancelled = false;
    // The first flight waits for the web font, so the wordmark has its final width.
    document.fonts.ready.then(() => {
      if (cancelled) return;
      fly();
      timer = setInterval(fly, LOOP_MS);
    });

    return () => {
      cancelled = true;
      clearInterval(timer);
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
