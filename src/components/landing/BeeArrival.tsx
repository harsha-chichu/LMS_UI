"use client";

import { useEffect, useRef } from "react";
import { Bee } from "@/components/brand/Bee";

const SEEN_KEY = "beprep-bee-arrived";

/**
 * Wraps the landing logo. Once per browser session, on wider screens and
 * with motion allowed, a bee flies in from the hero and settles into the
 * logo's hexagon, which gives one small pulse (.bee-arrival in globals.css).
 * Nothing renders visibly until the effect starts it, so the page stays static.
 */
export function BeeArrival({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const beeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const bee = beeRef.current;
    const hex = wrap?.querySelector("svg");
    if (!wrap || !bee || !hex) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!matchMedia("(min-width: 640px)").matches || window.scrollY > 80) return;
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
    bee.querySelector(".bee-arrival-pulse")?.addEventListener("animationend", () => delete bee.dataset.fly, {
      once: true,
    });
  }, []);

  return (
    <div ref={wrapRef} className="relative">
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
