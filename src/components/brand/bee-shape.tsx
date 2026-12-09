/**
 * The bee's drawing, without hooks, so both the page's Bee (a client
 * component) and server-drawn images (app/opengraph-image.tsx) can use it.
 */

/** Honey stays honey whatever accent someone picks: a bee should look like a bee. */
export const HONEY = "#ffb000";

export const BEE_VIEWBOX = "0 0 32 24";

/**
 * A small geometric bee facing right, in a 32×24 box: honey body with two
 * black stripes, a dark head and two see-through wings. `clipId` must be
 * unique on the page; the wings carry .bee-wings for the page's flutter.
 */
export function BeeShapes({ clipId }: { clipId: string }) {
  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="15" cy="15" rx="10" ry="6.5" />
        </clipPath>
      </defs>
      <g className="bee-wings">
        <ellipse cx="12.5" cy="7" rx="4.6" ry="6.2" transform="rotate(-22 12.5 7)" fill="#fff" fillOpacity="0.7" />
        <ellipse cx="17.5" cy="7.5" rx="4" ry="5.6" transform="rotate(18 17.5 7.5)" fill="#fff" fillOpacity="0.55" />
      </g>
      <path d="M5.4 15 2 16.3 5.6 17.2Z" fill="#1a1a1a" />
      <ellipse cx="15" cy="15" rx="10" ry="6.5" fill={HONEY} />
      <g clipPath={`url(#${clipId})`} fill="#1a1a1a">
        <rect x="11" y="7" width="2.6" height="16" />
        <rect x="16.4" y="7" width="2.6" height="16" />
      </g>
      <circle cx="26" cy="14" r="3.8" fill="#1a1a1a" />
      <circle cx="27.3" cy="12.9" r="0.9" fill="#fff" fillOpacity="0.85" />
    </>
  );
}
