import type { Cell, Flight, Point } from "@/components/brand/hive";

/**
 * Where the hive backdrop's two lattice fragments sit, cell by cell. Shared by
 * the backdrop on public pages (HiveBackdrop), the live one on signed-in pages
 * (YourHive) and the link preview image (app/opengraph-image.tsx).
 */

/** A cell's corner radius, in CSS pixels. */
export const R = 26;
/** Honey sits a little inside the bonds, as the comb grids' cells sit inside their walls. */
export const HONEY_R = R * 0.8;

/** Honey in a cell: how full (0-1), and whether it's sealed with a wax cap. */
export type Honey = { cell: Cell; level: number; sealed?: boolean };

export type HiveCorner = {
  /** Picks its corner, mask and timing in globals.css (.hive-a, .hive-b). */
  id: "a" | "b";
  width: number;
  height: number;
  /** Where cell [0, 0] is centred, in the corner's box. */
  origin: Point;
  cells: Cell[];
  /** Cells drawn with benzene's inner double bonds. Never a honey slot, so no line crosses honey. */
  benzene: Cell[];
  /**
   * Cells that hold a week's honey, in the order they fill: radiating out from
   * the corner, all fully on screen and inside the unfaded part of the mask.
   */
  slots: Cell[];
  /** Honey on the public pages: just decoration. */
  decor: Honey[];
  /** The cell the bee visits on the public pages. */
  decorVisit: Cell;
  /** How the bee comes and goes; see Flight. */
  flight: Flight;
};

/**
 * Two fragments of the lattice, each running off its corner of the screen:
 * dense in the corner, thinning towards the page. The bee comes in from beyond
 * the edge and leaves the same way, facing right while it works.
 */
export const CORNERS: [HiveCorner, HiveCorner] = [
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
      [3, 0],
      [4, 0],
      [7, 3],
    ],
    slots: [
      [7, 0],
      [7, 1],
      [6, 1],
      [7, 2],
      [6, 2],
      [5, 0],
      [5, 1],
    ],
    decor: [
      { cell: [8, 2], level: 1, sealed: true },
      { cell: [7, 1], level: 0.7 },
      { cell: [7, 2], level: 0.4 },
      { cell: [6, 1], level: 0.2 },
    ],
    decorVisit: [7, 2],
    flight: { from: [200, -30], in1: [5, 70], in2: [-61, 0], out1: [39, 0], out2: [-30, 30], to: [390, 50] },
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
      [0, 3],
      [4, 4],
      [5, 4],
    ],
    slots: [
      [1, 4],
      [1, 3],
      [2, 4],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 3],
    ],
    decor: [
      { cell: [1, 4], level: 1, sealed: true },
      { cell: [1, 3], level: 0.7 },
      { cell: [2, 4], level: 0.4 },
      { cell: [3, 4], level: 0.2 },
    ],
    decorVisit: [2, 4],
    flight: { from: [-30, 120], in1: [50, 10], in2: [-38, 0], out1: [32, 0], out2: [-20, -55], to: [160, 275] },
  },
];
