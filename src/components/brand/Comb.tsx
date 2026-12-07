import { cn } from "@/lib/utils";

/**
 * Honeycomb grids (the activity heatmap and its landing preview): one column
 * per week, flat-top hexagon cells, every other column dropped half a cell so
 * the columns interlock like comb. Each cell is a box 0.75 hexagons wide; the
 * hexagon inside overhangs it on both sides into the next column's gaps.
 */

/** Fill per activity level, from empty to busiest. */
export const COMB_LEVELS = ["bg-(--heat-0)", "bg-(--heat-1)", "bg-(--heat-2)", "bg-(--heat-3)", "bg-brand"];

/** Grid classes for the cells; set `--cols` on it (see combStyle). */
export const COMB_GRID = "grid grid-flow-col grid-cols-[repeat(var(--cols),minmax(0,1fr))] grid-rows-7";

/** `--cols`, plus room below for the dropped columns (half a cell, which is 1/0.866 as tall as it is wide). */
export function combStyle(cols: number): React.CSSProperties {
  return { "--cols": cols, paddingBottom: `calc(100% / ${cols} / 1.732)` } as React.CSSProperties;
}

/** Classes for a cell's own box: the column it's in decides whether it drops. */
export function combCellClass(column: number) {
  return cn("relative block aspect-[13/15]", column % 2 === 1 && "translate-y-1/2");
}

/**
 * The hexagon inside a cell. With `interactive`, the cell's own element must
 * carry `group`: hover, `aria-pressed` and keyboard focus then show a hexagon
 * ring (subtle, white, accent; focus wins) with a dark gap before the shrunken
 * fill, so the ring reads even on the busiest, accent-filled days.
 *
 * With `fillDelay` (ms), the cell starts empty and fills with its colour that
 * long after the nearest `Reveal` scrolls into view (.comb-fill in globals.css).
 *
 * With `today`, the cell also gets the layers today's cell plays with: a honey
 * glow (breathing while the cell's element carries `data-today-empty`, or one
 * pulse for another session) and honey that rises in for the day's first
 * session. The cell's element drives them with data attributes; see
 * ActivityHeatmap and .comb-today-* in globals.css.
 */
export function CombHex({
  level,
  interactive,
  fillDelay,
  today,
}: {
  level: number;
  interactive?: boolean;
  fillDelay?: number;
  today?: boolean;
}) {
  const box = "hex pointer-events-none absolute inset-y-0 left-1/2 w-[133.4%] -translate-x-1/2";
  const shown = "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-pressed:opacity-100";
  const shrink = "group-hover:scale-[0.6] group-focus-visible:scale-[0.6] group-aria-pressed:scale-[0.6]";
  return (
    <>
      {interactive && (
        <>
          <span
            aria-hidden
            className={cn(
              box,
              shown,
              "scale-[0.98] bg-subtle group-aria-pressed:bg-foreground group-focus-visible:bg-brand!",
            )}
          />
          <span aria-hidden className={cn(box, shown, "scale-[0.76] bg-surface")} />
        </>
      )}
      <span
        aria-hidden
        className={cn(
          box,
          "scale-[0.84]",
          COMB_LEVELS[level],
          interactive && shrink,
          fillDelay !== undefined && "comb-fill",
          today && "comb-today-fill",
        )}
        style={fillDelay !== undefined ? ({ "--d": `${fillDelay}ms` } as React.CSSProperties) : undefined}
      />
      {today && (
        <>
          <span aria-hidden className={cn(box, "comb-today-overlay scale-[0.84]", interactive && shrink)}>
            <span className={cn("comb-today-rise absolute inset-0", COMB_LEVELS[level])} />
          </span>
          <span aria-hidden className={cn(box, "comb-today-glow scale-[0.84] bg-brand", interactive && shrink)} />
        </>
      )}
    </>
  );
}
