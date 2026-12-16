import { ImageResponse } from "next/og";
import { BeeShapes, HONEY } from "@/components/brand/bee-shape";
import {
  type Cell,
  type Point,
  cellCenter,
  danglingBonds,
  doubleBonds,
  fmt,
  hexPath,
  honeySurface,
  lattice,
} from "@/components/brand/hive";
import { CORNERS, HONEY_R, type Honey, R } from "@/components/brand/hive-layout";
import { BRAND_NAME } from "@/lib/brand";

/**
 * The link preview card (Open Graph, and X through twitter:card in the root
 * layout), for every page: the wordmark and the landing page's headline on
 * black, beside the hive's top corner drawn large, with a bee at a cell.
 * Generated once at build.
 */

export const alt = `${BRAND_NAME}: knowing it isn’t enough, saying it is. Practise saying your interview answers out loud. A honeycomb drawn like a carbon lattice, with a bee storing honey.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const HEADLINE = ["knowing it isn’t enough.", "saying it is.", "bee prepared."];
const SUBLINE = "free practice for saying your interview answers out loud.";

/**
 * Inter Tight (the site's face) at one weight, cut down to the card's letters:
 * Google Fonts serves TrueType to a client that isn't a browser.
 */
async function interTight(weight: number, text: string) {
  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Inter+Tight:wght@${weight}&text=${encodeURIComponent(text)}`,
  ).then((res) => res.text());
  const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!url) throw new Error("no TrueType font in the Google Fonts response");
  return fetch(url).then((res) => res.arrayBuffer());
}

/**
 * The card's fonts, fetched once and cached. Not at module scope: every
 * page's metadata reads this module, and with cacheComponents an uncached
 * fetch there never settles while pages prerender, so the whole build stalls.
 * Without the network the card still renders, in Next's bundled face.
 */
async function cardFonts() {
  "use cache";
  try {
    const [semibold, regular] = await Promise.all([
      interTight(600, BRAND_NAME + HEADLINE.join("")),
      interTight(400, SUBLINE),
    ]);
    return [
      { name: "Inter Tight", data: semibold, weight: 600 as const, style: "normal" as const },
      { name: "Inter Tight", data: regular, weight: 400 as const, style: "normal" as const },
    ];
  } catch {
    return undefined;
  }
}

/** The lattice is drawn this many times the backdrop's size. */
const SCALE = 1.75;
/** The bee's width in the lattice's units (its drawing is 32×24). */
const BEE_WIDTH = 22;

/** The top corner, brighter than on the page so it reads as a thumbnail, with honey that tells the story. */
function Lattice() {
  const corner = CORNERS[0];
  const [s0, s1, s2, s3, s4, s5] = corner.slots;
  const honey: Honey[] = [
    { cell: s0, level: 1, sealed: true },
    { cell: s1, level: 1 },
    { cell: s2, level: 1, sealed: true },
    { cell: s3, level: 0.45 },
    { cell: s4, level: 0.7 },
    { cell: s5, level: 0.2 },
  ];
  const visit = s3;
  const center = (cell: Cell) => cellCenter(cell, R, corner.origin);
  const { atoms, bonds } = lattice(corner.cells, R, corner.origin);
  const stubs = danglingBonds(bonds, R * 0.42);
  const line = ([[x1, y1], [x2, y2]]: readonly [Point, Point]) => ({ x1: fmt(x1), y1: fmt(y1), x2: fmt(x2), y2: fmt(y2) });
  const [vx, vy] = center(visit);

  return (
    <svg
      width={corner.width * SCALE}
      height={corner.height * SCALE}
      viewBox={`0 0 ${corner.width} ${corner.height}`}
    >
      <defs>
        {honey.map(({ cell }) => (
          <clipPath key={cell.join()} id={`og-${cell.join("-")}`}>
            <path d={hexPath(center(cell), HONEY_R)} />
          </clipPath>
        ))}
      </defs>
      {honey.map(({ cell, level }) => {
        const c = center(cell);
        const top = honeySurface(c, HONEY_R, level);
        return (
          <g key={cell.join()} clipPath={`url(#og-${cell.join("-")})`}>
            <rect
              x={fmt(c[0] - HONEY_R)}
              y={fmt(top)}
              width={fmt(2 * HONEY_R)}
              height={fmt(c[1] + HONEY_R - top)}
              fill={HONEY}
              fillOpacity="0.3"
            />
            {level < 1 && (
              <line
                {...line([
                  [c[0] - HONEY_R, top],
                  [c[0] + HONEY_R, top],
                ])}
                stroke={HONEY}
                strokeOpacity="0.8"
              />
            )}
          </g>
        );
      })}
      {honey
        .filter(({ sealed }) => sealed)
        .map(({ cell }) => (
          <path
            key={cell.join()}
            d={hexPath(center(cell), HONEY_R * 0.62)}
            fill="none"
            stroke={HONEY}
            strokeOpacity="0.6"
          />
        ))}
      {bonds.map((bond, i) => (
        <line key={i} {...line(bond)} stroke="#fff" strokeOpacity="0.16" />
      ))}
      {stubs.map((stub, i) => (
        <line key={i} {...line(stub)} stroke="#fff" strokeOpacity="0.1" strokeLinecap="round" />
      ))}
      {corner.benzene.flatMap((cell) =>
        doubleBonds(center(cell), R).map((bond, i) => (
          <line key={`${cell.join()}-${i}`} {...line(bond)} stroke="#fff" strokeOpacity="0.13" strokeLinecap="round" />
        )),
      )}
      {atoms.map(([x, y], i) => (
        <circle key={i} cx={fmt(x)} cy={fmt(y)} r="1.6" fill="#fff" fillOpacity="0.26" />
      ))}
      {/* A <g>, not a nested <svg>: the renderer draws a nested one twice. */}
      <g transform={`translate(${fmt(vx - BEE_WIDTH / 2)} ${fmt(vy - 8 - (BEE_WIDTH * 0.75) / 2)}) scale(${BEE_WIDTH / 32})`}>
        {BeeShapes({ clipId: "og-bee" })}
      </g>
    </svg>
  );
}

export default async function Image() {
  const fonts = await cardFonts();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#000",
          backgroundImage:
            "radial-gradient(circle at 82% 12%, rgba(255,176,0,0.2), rgba(0,0,0,0) 48%), radial-gradient(circle at 8% 0%, rgba(255,176,0,0.08), rgba(0,0,0,0) 40%)",
          color: "#fff",
          fontFamily: fonts ? "Inter Tight" : undefined,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            display: "flex",
            maskImage: "radial-gradient(circle at 100% 0%, #000 38%, rgba(0,0,0,0) 82%)",
          }}
        >
          <Lattice />
        </div>
        <div style={{ display: "flex", flexDirection: "column", padding: "72px 80px", height: "100%" }}>
          <div style={{ display: "flex", alignItems: "baseline", fontSize: 40, fontWeight: 600, letterSpacing: "-0.03em" }}>
            {BRAND_NAME}
            <svg width="15" height="15" viewBox="0 0 24 24" style={{ marginLeft: 4 }}>
              <path d="M12 1.6 21 6.8v10.4L12 22.4 3 17.2V6.8Z" fill={HONEY} stroke={HONEY} strokeWidth="2" strokeLinejoin="round" />
            </svg>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
            {HEADLINE.map((text, i) => (
              <div
                key={text}
                style={{
                  fontSize: 80,
                  fontWeight: 600,
                  lineHeight: 1.04,
                  letterSpacing: "-0.045em",
                  color: i === HEADLINE.length - 1 ? HONEY : "#fff",
                }}
              >
                {text}
              </div>
            ))}
            <div style={{ marginTop: 28, fontSize: 30, fontWeight: 400, color: "rgba(255,255,255,0.72)" }}>{SUBLINE}</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
