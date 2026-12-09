import { describe, expect, it } from "vitest";
import {
  beeFlight,
  cellCenter,
  cubicLength,
  danglingBonds,
  doubleBonds,
  hexVertices,
  honeySurface,
  lattice,
} from "@/components/brand/hive";

const R = 26;
const APOTHEM = (R * Math.sqrt(3)) / 2;
const close = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe("cellCenter", () => {
  it("drops odd columns half a cell", () => {
    const [x0, y0] = cellCenter([0, 0], R);
    const [x1, y1] = cellCenter([1, 0], R);
    close(x1 - x0, 1.5 * R);
    close(y1 - y0, APOTHEM);
  });
});

describe("lattice", () => {
  it("gives one cell six atoms and six bonds", () => {
    const { atoms, bonds } = lattice([[0, 0]], R);
    expect(atoms).toHaveLength(6);
    expect(bonds).toHaveLength(6);
  });

  it("shares the edge and both corners between neighbouring cells", () => {
    // [1, 0] sits below and to the right of [0, 0]; [0, 1] is straight below it.
    for (const pair of [
      [
        [0, 0],
        [1, 0],
      ],
      [
        [0, 0],
        [0, 1],
      ],
    ] as const) {
      const { atoms, bonds } = lattice(pair, R);
      expect(atoms).toHaveLength(10);
      expect(bonds).toHaveLength(11);
    }
  });

  it("makes every bond the cell's side length", () => {
    const { bonds } = lattice(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [2, 0],
      ],
      R,
    );
    for (const [[x1, y1], [x2, y2]] of bonds) close(Math.hypot(x2 - x1, y2 - y1), R);
  });
});

describe("danglingBonds", () => {
  it("points one bond straight out of each corner of a lone cell", () => {
    const center = cellCenter([0, 0], R);
    const stubs = danglingBonds(lattice([[0, 0]], R).bonds, 10);
    expect(stubs).toHaveLength(6);
    for (const [[x1, y1], [x2, y2]] of stubs) {
      close(Math.hypot(x2 - x1, y2 - y1), 10);
      close(Math.hypot(x2 - center[0], y2 - center[1]), R + 10);
    }
  });

  it("leaves atoms with all three bonds alone", () => {
    // Three cells round one corner: 13 atoms, of which that corner and the far
    // ends of the three shared edges have all three bonds.
    const { atoms, bonds } = lattice(
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      R,
    );
    expect(atoms).toHaveLength(13);
    expect(danglingBonds(bonds, 10)).toHaveLength(9);
  });
});

describe("doubleBonds", () => {
  it("draws three lines inside the cell, parallel to alternate edges", () => {
    const center = cellCenter([2, 3], R);
    const edges = hexVertices(center, R);
    const lines = doubleBonds(center, R);
    expect(lines).toHaveLength(3);
    lines.forEach(([[x1, y1], [x2, y2]], i) => {
      const mid = Math.hypot((x1 + x2) / 2 - center[0], (y1 + y2) / 2 - center[1]);
      expect(mid).toBeLessThan(APOTHEM);
      expect(mid).toBeGreaterThan(APOTHEM / 2);
      const [a, b] = [edges[i * 2], edges[(i * 2 + 1) % 6]];
      // Parallel: the cross product of the two directions is zero.
      close((x2 - x1) * (b[1] - a[1]) - (y2 - y1) * (b[0] - a[0]), 0);
    });
  });
});

describe("honeySurface", () => {
  it("runs from the bottom edge (empty) to the top edge (full)", () => {
    close(honeySurface([0, 0], R, 0), APOTHEM);
    close(honeySurface([0, 0], R, 0.5), 0);
    close(honeySurface([0, 0], R, 1), -APOTHEM);
  });
});

describe("cubicLength", () => {
  it("measures a straight curve as its chord", () => {
    expect(cubicLength([0, 0], [10, 0], [20, 0], [30, 0])).toBeCloseTo(30, 6);
  });
});

describe("beeFlight", () => {
  const flight = {
    from: [60, 10],
    in1: [0, 40],
    in2: [-20, 0],
    out1: [20, 0],
    out2: [0, 40],
    to: [140, 10],
  } as const;

  it("waits halfway along a symmetric visit", () => {
    const { path, arrive } = beeFlight([100, 50], flight);
    expect(arrive).toBeCloseTo(50, 6);
    expect(path).toBe("M60 10C60 50 80 50 100 50C120 50 140 50 140 10");
  });

  it("starts and ends at the same points whichever cell it visits", () => {
    const { path } = beeFlight([120, 90], flight);
    expect(path.startsWith("M60 10C60 50 100 90 120 90C140 90 140 50 140 10")).toBe(true);
  });
});
