"use client";

import { useId } from "react";
import { BEE_VIEWBOX, BeeShapes, HONEY } from "@/components/brand/bee-shape";
import { cn } from "@/lib/utils";

/**
 * A small geometric bee facing right: honey body with two black stripes, a
 * dark head and two see-through wings that flutter (.bee-wings in globals.css,
 * off under reduced motion). Decorative only. The drawing is in bee-shape.tsx.
 */
export function Bee({ className }: { className?: string }) {
  const clip = `bee${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg viewBox={BEE_VIEWBOX} aria-hidden className={cn("overflow-visible", className)}>
      <BeeShapes clipId={clip} />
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

/**
 * A tiny bee flying a figure-eight: the inline "working on it" mark, in place
 * of loading dots (.buzz-path in globals.css). Holds still under reduced motion.
 */
export function BuzzLoader({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-block h-3.5 w-7 shrink-0", className)}>
      <span className="buzz-path absolute top-0 left-0">
        <Bee className="w-3" />
      </span>
    </span>
  );
}

/**
 * A lost bee, for errors: it wanders an uneven loop over a faint dotted trail,
 * stops to look one way and the other, then wanders on (.lost-* in globals.css).
 * The resting bee stays for empty states; this one means something went wrong.
 * Still and tilted under reduced motion.
 */
export function LostBee({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("relative h-14 w-20 shrink-0", className)}>
      <svg viewBox="0 0 80 56" className="absolute inset-0 size-full overflow-visible">
        <path
          d="M40 40C24 42 14 30 20 20 26 9 46 8 54 16 62 24 58 38 40 40Z"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeDasharray="0.1 4.5"
          className="text-foreground"
        />
      </svg>
      <span className="lost-mark absolute top-0 right-1 text-[13px] leading-none font-semibold text-subtle">?</span>
      <div className="lost-path absolute top-0 left-0">
        <div className="lost-look">
          <Bee className="w-[22px]" />
        </div>
      </div>
    </div>
  );
}

/** A small honey crown for the week's #1, perched on their avatar. Place it with `className`. */
export function QueenCrown({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 13" aria-hidden className={cn("pointer-events-none overflow-visible", className)}>
      <path
        d="M2 11.2 1.2 3.4l4.4 3.4L9 1.2l3.4 5.6 4.4-3.4-.8 7.8Z"
        fill={HONEY}
        stroke="#1a1a1a"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="8.4" r="1.1" fill="#1a1a1a" fillOpacity="0.55" />
    </svg>
  );
}
