import { Bee } from "@/components/brand/Bee";

/** The score that earns a bee on the ring (the "pure honey" milestone's bar). */
export const HONEY_SCORE = 80;

/**
 * The total as a ring out of 100. With `celebrate` (the report), the ring pours
 * in like honey and, at HONEY_SCORE or more, a bee lands on its tip
 * (.score-fill / .score-bee in globals.css; shown settled under reduced motion).
 */
export function ScoreRing({ score, size = 128, celebrate }: { score: number; size?: number; celebrate?: boolean }) {
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, score));
  const filled = (value / 100) * c;
  // Where the ring ends: clockwise from the top.
  const angle = (value / 100) * 2 * Math.PI;
  const tip = { x: size / 2 + r * Math.sin(angle), y: size / 2 - r * Math.cos(angle) };

  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`score ${score} out of 100`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          className={celebrate ? "score-fill" : "transition-[stroke-dasharray] duration-700"}
          style={celebrate ? ({ "--c": `${c}px` } as React.CSSProperties) : undefined}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[38px] leading-none font-medium tabular-nums">{score}</span>
        <span className="mt-1.5 text-[12px] text-foreground/70">out of 100</span>
      </div>
      {celebrate && score >= HONEY_SCORE && (
        <span aria-hidden className="pointer-events-none absolute size-0" style={{ left: tip.x, top: tip.y }}>
          <span className="score-bee absolute -top-[19px] -left-[12px]">
            <Bee className="w-6" />
          </span>
        </span>
      )}
    </div>
  );
}
