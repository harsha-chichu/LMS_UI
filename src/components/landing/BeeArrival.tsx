"use client";

import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";

const SEEN_KEY = "beprep-bee-arrived";

/**
 * Wraps the landing logo. Once per tab session, on wider screens, with motion
 * allowed and the page at the top, a bee flies in from the hero and settles
 * into the logo's hexagon (its `data-hex` mark), which gives one small pulse
 * (.bee-arrival in globals.css). Nothing shows until the effect starts it, so
 * the page stays static. The flight is cleared when it ends, is cancelled, or
 * the route is hidden (cacheComponents keeps it mounted), so it never replays.
 */
export function BeeArrival({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const beeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const bee = beeRef.current;
    if (!wrap || !bee) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(min-width: 640px)").matches) return;

    let cancelled = false;
    const land = () => delete bee.dataset.fly;
    // Measure after the web font is in, or the wordmark may still change width under the bee.
    document.fonts.ready.then(() => {
      const hex = wrap.querySelector("[data-hex]");
      if (cancelled || !hex || window.scrollY > 80) return;
      try {
        if (sessionStorage.getItem(SEEN_KEY)) return;
        sessionStorage.setItem(SEEN_KEY, "1");
      } catch {
        return; // no storage: we can't promise "once", so don't fly at all
      }
      const box = wrap.getBoundingClientRect();
      const mark = hex.getBoundingClientRect();
      bee.style.left = `${mark.left - box.left + mark.width / 2}px`;
      bee.style.top = `${mark.top - box.top + mark.height / 2}px`;
      bee.dataset.fly = "";
      // The pulse finishes last; then take the bee out of the page again.
      const pulse = bee.querySelector(".bee-arrival-pulse");
      pulse?.addEventListener("animationend", land, { once: true });
      pulse?.addEventListener("animationcancel", land, { once: true });
    });

    return () => {
      cancelled = true;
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
