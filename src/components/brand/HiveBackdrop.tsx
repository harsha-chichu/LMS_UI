import { Bee } from "@/components/brand/Bee";
import {
  type Cell,
  type Flight,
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
import { cn } from "@/lib/utils";

/** A cell's corner radius, in CSS pixels. */
const R = 26;
/** Honey sits a little inside the bonds, as the comb grids' cells sit inside their walls. */
const HONEY_R = R * 0.8;
/** How much fuller (0-1) the visited cell gets while the bee is there. */
const RISE = 0.14;
/** The bee hovers this far above the visited cell's centre, just over its honey. */
const HOVER_LIFT = 7;

type Cluster = {
  /** Picks its corner, mask and timing in globals.css (.hive-a, .hive-b). */
  id: "a" | "b";
  width: number;
  height: number;
  /** Where cell [0, 0] is centred, in the cluster's box. */
  origin: Point;
  cells: Cell[];
  /** Cells drawn with benzene's inner double bonds. */
  benzene: Cell[];
  /** Cells holding honey, and how full (0-1). A full cell is capped with wax. */
  honey: { cell: Cell; level: number }[];
  /** The honey cell the bee visits, and how it flies there and away. */
  visit: Cell;
  flight: Flight;
};

/**
 * Two fragments of the lattice, each running off its corner of the screen:
 * dense in the corner, thinning towards the page. The bee comes in from beyond
 * the edge and leaves the same way, facing right while it works.
 */
const CLUSTERS: Cluster[] = [
  {
    id: "a",
    width: 340,
    height: 300,
    origin: [28, 0],
    cells: [
      [3, 0],
      [4, 0],
      [5, 0],
      [5, 1],
      [6, 0],
      [6, 1],
      [6, 2],
      [7, 0],
      [7, 1],
      [7, 2],
      [7, 3],
      [8, 0],
      [8, 1],
      [8, 2],
      [8, 3],
      [8, 4],
    ],
    benzene: [
      [4, 0],
      [5, 1],
      [6, 2],
    ],
    honey: [
      { cell: [8, 2], level: 1 },
      { cell: [7, 1], level: 0.7 },
      { cell: [7, 2], level: 0.4 },
      { cell: [6, 1], level: 0.2 },
    ],
    visit: [7, 2],
    flight: { from: [-101, -136], in1: [-96, -66], in2: [-61, 0], out1: [39, 0], out2: [59, -26], to: [89, -56] },
  },
  {
    id: "b",
    width: 280,
    height: 240,
    origin: [0, 240 - 5 * R * Math.sqrt(3)],
    cells: [
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 3],
      [3, 4],
      [4, 4],
      [4, 5],
      [5, 4],
    ],
    benzene: [
      [1, 2],
      [2, 3],
      [4, 4],
    ],
    honey: [
      { cell: [1, 4], level: 1 },
      { cell: [1, 3], level: 0.7 },
      { cell: [2, 4], level: 0.4 },
      { cell: [3, 4], level: 0.2 },
    ],
    visit: [2, 4],
    flight: { from: [-108, -69], in1: [-58, -59], in2: [-38, 0], out1: [32, 0], out2: [62, 31], to: [82, 86] },
  },
];

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];

function HiveCluster({ cluster }: { cluster: Cluster }) {
  const { id, width, height, origin } = cluster;
  const center = (cell: Cell) => cellCenter(cell, R, origin);
  const { atoms, bonds } = lattice(cluster.cells, R, origin);
  const stubs = danglingBonds(bonds, R * 0.42);
  const [vx, vy] = center(cluster.visit);
  const { path, arrive } = beeFlight([vx, vy - HOVER_LIFT], cluster.flight);
  const line = ([[x1, y1], [x2, y2]]: readonly [Point, Point]) => ({
    x1: fmt(x1),
    y1: fmt(y1),
    x2: fmt(x2),
    y2: fmt(y2),
  });

  return (
    <div className={cn("hive-cluster", `hive-${id}`)} style={{ width, height }}>
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="overflow-visible">
        <defs>
          {cluster.honey.map(({ cell }) => (
            <clipPath key={cell.join()} id={`hive-${id}-${cell.join("-")}`}>
              <path d={hexPath(center(cell), HONEY_R)} />
            </clipPath>
          ))}
        </defs>

        {cluster.honey.map(({ cell, level }) => {
          const c = center(cell);
          const top = honeySurface(c, HONEY_R, level);
          const visited = same(cell, cluster.visit);
          // Taller than the cell, so the rising honey never shows a bottom edge.
          const bottom = c[1] + HONEY_R + 8;
          return (
            <g key={cell.join()} clipPath={`url(#hive-${id}-${cell.join("-")})`}>
              <g
                className={visited ? "hive-honey" : undefined}
                style={
                  visited
                    ? ({ "--rise": `${fmt(-2 * HONEY_R * (Math.sqrt(3) / 2) * RISE)}px` } as React.CSSProperties)
                    : undefined
                }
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
        {cluster.honey
          .filter(({ level }) => level >= 1)
          .map(({ cell }) => (
            <path key={cell.join()} className="hive-cap" d={hexPath(center(cell), HONEY_R * 0.62)} />
          ))}

        {bonds.map((bond, i) => (
          <line key={i} className="hive-bond" {...line(bond)} />
        ))}
        {stubs.map((stub, i) => (
          <line key={i} className="hive-stub" {...line(stub)} />
        ))}
        {cluster.benzene.flatMap((cell) =>
          doubleBonds(center(cell), R).map((bond, i) => (
            <line key={`${cell.join()}-${i}`} className="hive-double" {...line(bond)} />
          )),
        )}
        {atoms.map(([x, y], i) => (
          <circle key={i} className="hive-atom" cx={fmt(x)} cy={fmt(y)} r="1.6" />
        ))}
      </svg>

      <div
        className="hive-bee absolute top-0 left-0"
        style={{ offsetPath: `path("${path}")`, "--arrive": `${fmt(arrive)}%` } as React.CSSProperties}
      >
        <div className="hive-bee-hover">
          <Bee className="w-4" />
        </div>
      </div>
    </div>
  );
}

/**
 * Faint background art behind a page: pieces of a carbon lattice, drawn like a
 * chemist's benzene rings, that are also honeycomb. Some cells hold honey, and
 * now and then a bee flies in, hovers over a cell while its honey rises, and
 * flies off (.hive-* in globals.css). The two corners take turns, so at most
 * one bee is about. On phones only the top corner shows, smaller. Under
 * reduced motion the bees wait on their cells and nothing moves.
 *
 * Fixed behind everything (z -10), so cards and text always sit on top; keep
 * it out of the live interview and admin, where nothing should pull the eye.
 */
export function HiveBackdrop() {
  return (
    <div aria-hidden className="hive-backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {CLUSTERS.map((cluster) => (
        <HiveCluster key={cluster.id} cluster={cluster} />
      ))}
    </div>
  );
}
