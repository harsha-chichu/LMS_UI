import { Bee } from "@/components/brand/Bee";

/** The score that earns a bee on the ring (the "pure honey" milestone's bar). */
export const HONEY_SCORE = 80;
/** From here a bee comes to wait by the HONEY_SCORE mark: nearly there. */
const NEAR_SCORE = 70;

/**
 * The total as a ring out of 100. With `celebrate` (the report), the ring pours
 * in like honey, a small comb cell outside the ring marks HONEY_SCORE (lit once
 * it's reached), and a bee either lands on the ring's tip (HONEY_SCORE or more)
 * or, from NEAR_SCORE, flies up to hover by the mark without landing
 * (.score-fill / .score-bee / .score-near in globals.css; shown settled under
 * reduced motion).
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
  // The HONEY_SCORE mark sits just outside the ring; a waiting bee a little further out.
  const at = (radius: number) => {
    const a = (HONEY_SCORE / 100) * 2 * Math.PI;
    return { x: size / 2 + radius * Math.sin(a), y: size / 2 - radius * Math.cos(a) };
  };
  const mark = at(r + stroke / 2 + 6);
  const waiting = at(r + stroke / 2 + 15);
  const reached = value >= HONEY_SCORE;

  return (
    <div
      className="relative"
      style={{ width: size, height: size }}
      role="img"
      aria-label={celebrate ? `score ${score} out of 100; pure honey is ${HONEY_SCORE} or more` : `score ${score} out of 100`}
    >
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
      {celebrate && (
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="pointer-events-none absolute size-[9px] -translate-x-1/2 -translate-y-1/2"
          style={{ left: mark.x, top: mark.y }}
        >
          <path
            d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8Z"
            fill={reached ? "var(--brand)" : "none"}
            stroke="var(--brand)"
            strokeOpacity={reached ? 1 : 0.55}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {celebrate && !reached && value >= NEAR_SCORE && (
        <span aria-hidden className="pointer-events-none absolute size-0" style={{ left: waiting.x, top: waiting.y }}>
          <span className="score-near absolute -top-[9px] -left-[11px]">
            <span className="score-near-hover block">
              <Bee className="w-[22px]" />
            </span>
          </span>
        </span>
      )}
      {celebrate && reached && (
        <span aria-hidden className="pointer-events-none absolute size-0" style={{ left: tip.x, top: tip.y }}>
          <span className="score-bee absolute -top-[19px] -left-[12px]">
            <Bee className="w-6" />
          </span>
        </span>
      )}
    </div>
  );
}
