"use client";

import { useEffect, useRef } from "react";

// Honey, from deep amber to pale cream, plus white.
const COLORS = ["#ffb000", "#ffd166", "#ffffff", "#ffe9a8", "#e69500"];
const DURATION_MS = 3200;

type Piece = { x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number; color: string; pollen: boolean };

/** A flat-top hexagon of the given width, centred on the origin. */
function hexagon(ctx: CanvasRenderingContext2D, size: number) {
  const r = size / 2;
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (Math.PI / 3) * k;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * A short burst of honeycomb confetti (hexagons, with a few round pollen
 * dots) from both bottom corners, drawn on a canvas that ignores clicks. Skipped for people who prefer reduced motion.
 *
 * `delay` (ms) holds the burst back, e.g. until a score has finished filling in.
 * `onDone` runs once it has finished, or straight away when it's skipped, so a
 * caller can unmount it rather than have it replay when a cached route is shown again.
 */
export function Confetti({ delay = 0, onDone }: { delay?: number; onDone?: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      doneRef.current?.();
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = Math.min(160, Math.round(w / 6));
    const pieces: Piece[] = Array.from({ length: count }, (_, i) => {
      const left = i % 2 === 0;
      const angle = ((left ? -60 : -120) + (Math.random() - 0.5) * 40) * (Math.PI / 180);
      const speed = 9 + Math.random() * 9;
      return {
        x: left ? 0 : w,
        y: h,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * (h / 700),
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[i % COLORS.length],
        pollen: Math.random() < 0.25,
      };
    });

    const start = performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      if (now < start) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = t > DURATION_MS - 800 ? Math.max(0, (DURATION_MS - t) / 800) : 1;
      for (const p of pieces) {
        p.vy += 0.28;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.pollen) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          hexagon(ctx, p.size);
        }
        ctx.restore();
      }
      if (t < DURATION_MS) frame = requestAnimationFrame(tick);
      else {
        ctx.clearRect(0, 0, w, h);
        doneRef.current?.();
      }
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [delay]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[60] h-full w-full" />;
}
