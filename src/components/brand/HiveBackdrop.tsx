import { Bee } from "@/components/brand/Bee";
import {
  type Cell,
  type Point,
  beeFlight,
  cellCenter,
  danglingBonds,
  doubleBonds,
  fmt,
  hexPath,
  honeySurface,
  lattice,
} from "@/components/brand/hive";
import { CORNERS, HONEY_R, type HiveCorner, type Honey, R } from "@/components/brand/hive-layout";
import { cn } from "@/lib/utils";

/** How much fuller (0-1) the visited cell gets while the bee is there. */
const RISE = 0.14;
/** The bee hovers this far above the visited cell's centre, just over its honey. */
const HOVER_LIFT = 7;
const APOTHEM = (HONEY_R * Math.sqrt(3)) / 2;

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const clipId = (corner: HiveCorner, cell: Cell) => `hive-${corner.id}-${cell.join("-")}`;

/**
 * One corner of the hive: the lattice, its honey, and a bee that visits
 * `visit` every 32s (.hive-* in globals.css).
 *
 * With `moment`, that cell plays a session just finished instead: the bee
 * flies straight in, the cell's honey rises from empty while it hovers, a wax
 * cap draws on if the cell is `sealed`, and `onMomentEnd` runs once the bee
 * has gone (the usual visits then carry on). With `fadeIn`, honey fades in as
 * it's drawn, for honey that arrives with data.
 */
export function HiveCluster({
  corner,
  honey,
  visit,
  moment,
  onMomentEnd,
  fadeIn,
}: {
  corner: HiveCorner;
  honey: Honey[];
  visit: Cell;
  moment?: { cell: Cell; sealed: boolean };
  onMomentEnd?: () => void;
  fadeIn?: boolean;
}) {
  const { id, width, height, origin } = corner;
  const center = (cell: Cell) => cellCenter(cell, R, origin);
  const { atoms, bonds } = lattice(corner.cells, R, origin);
  const stubs = danglingBonds(bonds, R * 0.42);
  const target = moment?.cell ?? visit;
  const [tx, ty] = center(target);
  const { path, arrive } = beeFlight([tx, ty - HOVER_LIFT], corner.flight);
  // The bee's cell gets honey to rise even when it's empty: a level-0 cell shows just its floor.
  const cells = honey.some((h) => same(h.cell, target)) ? honey : [...honey, { cell: target, level: 0 }];
  const line = ([[x1, y1], [x2, y2]]: readonly [Point, Point]) => ({
    x1: fmt(x1),
    y1: fmt(y1),
    x2: fmt(x2),
    y2: fmt(y2),
  });

  return (
    <div
      className={cn("hive-cluster", `hive-${id}`)}
      data-moment={moment ? "" : undefined}
      style={{ width, height }}
    >
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="overflow-visible">
        <defs>
          {cells.map(({ cell }) => (
            <clipPath key={cell.join()} id={clipId(corner, cell)}>
              <path d={hexPath(center(cell), HONEY_R)} />
            </clipPath>
          ))}
        </defs>

        {cells.map(({ cell, level }) => {
          const c = center(cell);
          const top = honeySurface(c, HONEY_R, level);
          const isMoment = moment && same(cell, moment.cell);
          const visited = !moment && same(cell, visit);
          // Taller than the cell, so rising honey never shows a bottom edge.
          const bottom = c[1] + HONEY_R + 8;
          const style = isMoment
            ? { "--depth": `${fmt(2 * APOTHEM * level)}px` }
            : visited
              ? { "--rise": `${fmt(-2 * APOTHEM * RISE)}px` }
              : undefined;
          // The fade-in sits on the outer group and never changes, so a moment ending doesn't replay it.
          return (
            <g key={cell.join()} clipPath={`url(#${clipId(corner, cell)})`} className={cn(fadeIn && "hive-honey-in")}>
              <g
                className={cn(visited && "hive-honey", isMoment && "hive-moment-rise")}
                style={style as React.CSSProperties | undefined}
              >
                <rect
                  className="hive-honey-fill"
                  x={fmt(c[0] - HONEY_R)}
                  y={fmt(top)}
                  width={fmt(2 * HONEY_R)}
                  height={fmt(bottom - top)}
                />
                {level < 1 && (
                  <line
                    className={cn("hive-meniscus", visited && "hive-glint")}
                    {...line([
                      [c[0] - HONEY_R, top],
                      [c[0] + HONEY_R, top],
                    ])}
                  />
                )}
              </g>
            </g>
          );
        })}
        {cells
          .filter(({ sealed }) => sealed)
          .map(({ cell }) => {
            const isMoment = moment && same(cell, moment.cell);
            return (
              <g key={cell.join()} className={cn(fadeIn && "hive-honey-in")}>
                <path
                  className={cn("hive-cap", isMoment && "hive-moment-seal")}
                  d={hexPath(center(cell), HONEY_R * 0.62)}
                  pathLength={isMoment ? 1 : undefined}
                />
              </g>
            );
          })}

        {bonds.map((bond, i) => (
          <line key={i} className="hive-bond" {...line(bond)} />
        ))}
        {stubs.map((stub, i) => (
          <line key={i} className="hive-stub" {...line(stub)} />
        ))}
        {corner.benzene.flatMap((cell) =>
          doubleBonds(center(cell), R).map((bond, i) => (
            <line key={`${cell.join()}-${i}`} className="hive-double" {...line(bond)} />
          )),
        )}
        {atoms.map(([x, y], i) => (
          <circle key={i} className="hive-atom" cx={fmt(x)} cy={fmt(y)} r="1.6" />
        ))}
      </svg>

      <div className="hive-bee-layer absolute inset-0">
        <div
          // Remounted for a moment, so its one-off flight starts from the top.
          key={moment ? "moment" : "loop"}
          className={cn("hive-bee absolute top-0 left-0", moment && "hive-bee-moment")}
          style={{ offsetPath: `path("${path}")`, "--arrive": `${fmt(arrive)}%` } as React.CSSProperties}
          onAnimationEnd={
            moment && onMomentEnd
              ? (e) => {
                  if (e.animationName === "hive-fly-once") onMomentEnd();
                }
              : undefined
          }
        >
          <div className="hive-bee-hover">
            <Bee className="w-4" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Faint background art behind a page: pieces of a carbon lattice, drawn like a
 * chemist's benzene rings, that are also honeycomb. Some cells hold honey, and
 * now and then a bee flies in, hovers over a cell while its honey rises, and
 * flies off. The two corners take turns, so at most one bee is about. On
 * phones only the top corner shows, smaller. Under reduced motion the bees
 * wait on their cells and nothing moves.
 *
 * This is the public pages' hive, with honey for decoration; signed-in pages
 * use YourHive, whose honey is the week's sessions. Fixed behind everything
 * (z -10), so cards and text always sit on top; keep it out of the live
 * interview and admin, where nothing should pull the eye.
 */
export function HiveBackdrop() {
  return (
    <div aria-hidden className="hive-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {CORNERS.map((corner) => (
        <HiveCluster key={corner.id} corner={corner} honey={corner.decor} visit={corner.decorVisit} />
      ))}
    </div>
  );
}
