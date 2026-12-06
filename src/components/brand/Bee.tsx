"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/** Honey stays honey whatever accent someone picks: a bee should look like a bee. */
const HONEY = "#ffb000";

/**
 * A small geometric bee facing right: honey body with two black stripes, a
 * dark head and two see-through wings that flutter (.bee-wings in globals.css,
 * off under reduced motion). Decorative only.
 */
export function Bee({ className }: { className?: string }) {
  const clip = `bee${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox="0 0 32 24" aria-hidden className={cn("overflow-visible", className)}>
      <defs>
        <clipPath id={clip}>
          <ellipse cx="15" cy="15" rx="10" ry="6.5" />
        </clipPath>
      </defs>
      <g className="bee-wings">
        <ellipse cx="12.5" cy="7" rx="4.6" ry="6.2" transform="rotate(-22 12.5 7)" fill="#fff" fillOpacity="0.7" />
        <ellipse cx="17.5" cy="7.5" rx="4" ry="5.6" transform="rotate(18 17.5 7.5)" fill="#fff" fillOpacity="0.55" />
      </g>
      <path d="M5.4 15 2 16.3 5.6 17.2Z" fill="#1a1a1a" />
      <ellipse cx="15" cy="15" rx="10" ry="6.5" fill={HONEY} />
      <g clipPath={`url(#${clip})`} fill="#1a1a1a">
        <rect x="11" y="7" width="2.6" height="16" />
        <rect x="16.4" y="7" width="2.6" height="16" />
      </g>
      <circle cx="26" cy="14" r="3.8" fill="#1a1a1a" />
      <circle cx="27.3" cy="12.9" r="0.9" fill="#fff" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * A bee doing the waggle dance: a straight, wiggling run up the middle, then a
 * loop back round, alternating sides. Shown while a session is being scored.
 * Holds still under reduced motion.
 */
export function WaggleBee({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative h-14 w-24", className)}>
      <div className="waggle-path absolute top-0 left-0">
        <div className="waggle-wiggle">
          <Bee className="w-[22px]" />
        </div>
      </div>
    </div>
  );
}

/**
 * A bee resting on a comb cell, for empty states: it bobs gently and gives its
 * wings a short flutter now and then (.bee-rest in globals.css). Still under
 * reduced motion.
 */
export function RestingBee({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative h-12 w-14 shrink-0", className)}>
      <svg viewBox="0 0 24 24" className="absolute bottom-0 left-1/2 size-9 -translate-x-1/2 overflow-visible">
        <path
          d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8Z"
          fill="color-mix(in srgb, var(--brand) 12%, transparent)"
          stroke="color-mix(in srgb, var(--brand) 55%, transparent)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <div className="bee-rest absolute top-0 left-1/2 -translate-x-1/2">
        <Bee className="w-6" />
      </div>
    </div>
  );
}
