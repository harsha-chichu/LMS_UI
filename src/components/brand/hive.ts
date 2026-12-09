/**
 * Geometry for the hive backdrop (HiveBackdrop.tsx): flat-top hexagons laid
 * out as comb, drawn the way a chemist draws a carbon lattice. Every corner is
 * an atom, every edge a bond, and a few cells get benzene's inner double bonds.
 * Pure functions, so the server and the browser draw exactly the same picture.
 */

export type Point = readonly [x: number, y: number];
export type Segment = readonly [from: Point, to: Point];
/** A cell by column and row. Odd columns sit half a cell lower, like the app's other comb grids. */
export type Cell = readonly [col: number, row: number];

const SQRT3 = Math.sqrt(3);

/** The centre of a cell of corner radius `r`, with cell [0, 0] centred on `origin`. */
export function cellCenter([col, row]: Cell, r: number, origin: Point = [0, 0]): Point {
  return [origin[0] + 1.5 * r * col, origin[1] + SQRT3 * r * (row + (col & 1) / 2)];
}

/** A flat-top hexagon's six corners, clockwise from the right-hand one (y points down). */
export function hexVertices([cx, cy]: Point, r: number): Point[] {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  });
}

/** Rounds for SVG attributes: two decimals is far finer than a pixel. */
export const fmt = (n: number) => String(Math.round(n * 100) / 100);

/** SVG path data for a flat-top hexagon. */
export function hexPath(center: Point, r: number) {
  return `M${hexVertices(center, r)
    .map(([x, y]) => `${fmt(x)} ${fmt(y)}`)
    .join("L")}Z`;
}

const pointKey = ([x, y]: Point) => `${Math.round(x * 100)},${Math.round(y * 100)}`;

/**
 * The atoms and bonds of a patch of cells. Neighbouring cells share corners
 * and edges; each is listed once, so no bond is drawn twice (and darker).
 */
export function lattice(cells: readonly Cell[], r: number, origin: Point = [0, 0]) {
  const atoms = new Map<string, Point>();
  const bonds = new Map<string, Segment>();
  for (const cell of cells) {
    const v = hexVertices(cellCenter(cell, r, origin), r);
    v.forEach((p, k) => {
      const q = v[(k + 1) % 6];
      if (!atoms.has(pointKey(p))) atoms.set(pointKey(p), p);
      const key = [pointKey(p), pointKey(q)].sort().join("|");
      if (!bonds.has(key)) bonds.set(key, [p, q]);
    });
  }
  return { atoms: [...atoms.values()], bonds: [...bonds.values()] };
}

/**
 * Short bonds off the patch's edge atoms (those with only two bonds), pointing
 * where the lattice would carry on, so the patch reads as a piece of a bigger
 * sheet. In a hexagonal lattice an atom's three bonds sum to zero, so the
 * missing one points against the sum of the other two.
 */
export function danglingBonds(bonds: readonly Segment[], length: number): Segment[] {
  const atoms = new Map<string, { at: Point; dx: number; dy: number; n: number }>();
  const add = (p: Point, q: Point) => {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const atom = atoms.get(pointKey(p)) ?? { at: p, dx: 0, dy: 0, n: 0 };
    atom.dx += (q[0] - p[0]) / len;
    atom.dy += (q[1] - p[1]) / len;
    atom.n += 1;
    atoms.set(pointKey(p), atom);
  };
  for (const [p, q] of bonds) {
    add(p, q);
    add(q, p);
  }
  return [...atoms.values()]
    .filter((atom) => atom.n === 2)
    .map(({ at, dx, dy }) => {
      const len = Math.hypot(dx, dy);
      return [at, [at[0] - (dx / len) * length, at[1] - (dy / len) * length]] as const;
    });
}

/**
 * Benzene's alternate double bonds: three lines just inside every other edge,
 * pulled in towards the centre (`inset`) and trimmed at both ends (`trim`).
 */
export function doubleBonds(center: Point, r: number, inset = 0.74, trim = 0.17): Segment[] {
  const v = hexVertices(center, r * inset);
  const lerp = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  return [0, 2, 4].map((k) => {
    const a = v[k];
    const b = v[(k + 1) % 6];
    return [lerp(a, b, trim), lerp(a, b, 1 - trim)] as const;
  });
}

/** Where the honey's surface is in a cell of corner radius `r` that is `level` (0-1) full. */
export function honeySurface([, cy]: Point, r: number, level: number) {
  const apothem = (r * SQRT3) / 2;
  return cy + apothem - 2 * apothem * level;
}

/** A cubic Bézier's length, measured along a fine polyline (well within a pixel here). */
export function cubicLength(p0: Point, p1: Point, p2: Point, p3: Point, steps = 64) {
  const at = (t: number): Point => {
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const d = t * t * t;
    return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
  };
  let length = 0;
  let prev = p0;
  for (let i = 1; i <= steps; i++) {
    const next = at(i / steps);
    length += Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    prev = next;
  }
  return length;
}

/**
 * A bee's visit to a cell. It always comes from `from` and leaves for `to`,
 * fixed points off the screen, so it never pops up mid-page whichever cell it
 * visits. Only the curves bend to the cell: `in1` is the heading it sets off
 * on (an offset from `from`), `in2` and `out1` are offsets from the point where
 * it hovers, and `out2` is how it heads into `to` (an offset from `to`). Keep
 * `in2` and `out1` level with the hover point, so the bee arrives and waits
 * facing right.
 */
export type Flight = { from: Point; in1: Point; in2: Point; out1: Point; out2: Point; to: Point };

/**
 * The visit as one SVG path through the hover point, and how far along it the
 * hover point is (percent of its length), which is where the bee waits.
 */
export function beeFlight(hover: Point, flight: Flight) {
  const plus = (base: Point, [dx, dy]: Point): Point => [base[0] + dx, base[1] + dy];
  const { from, to } = flight;
  const in1 = plus(from, flight.in1);
  const in2 = plus(hover, flight.in2);
  const out1 = plus(hover, flight.out1);
  const out2 = plus(to, flight.out2);
  const inbound = cubicLength(from, in1, in2, hover);
  const outbound = cubicLength(hover, out1, out2, to);
  const p = (pt: Point) => `${fmt(pt[0])} ${fmt(pt[1])}`;
  return {
    path: `M${p(from)}C${p(in1)} ${p(in2)} ${p(hover)}C${p(out1)} ${p(out2)} ${p(to)}`,
    arrive: (inbound / (inbound + outbound)) * 100,
  };
}
