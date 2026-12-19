/*
  Hand-drawn style line doodles for a "little kids" feel: crayon, ABC block, star, sun,
  backpack, apple, pencil and paper plane. Drawn in code (no image files, no picture rights).
  Each doodle uses the current text colour, so set it with a text-* class.
*/

type DoodleProps = { className?: string };

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export const CRAYON = <path d="M0 6h26v10H0z M26 6l8 5-8 5 M6 6v10 M20 6v10" />;
export const ABC_BLOCK = (
  <>
    <rect width="24" height="24" rx="3" />
    <path d="M7 18l5-12 5 12 M9 14h6" />
  </>
);
export const STAR = <path d="M12 0l3.5 7.5 8 1-6 5.5 1.6 8L12 18l-7.1 4 1.6-8-6-5.5 8-1z" />;
export const SUN = (
  <>
    <circle r="7" />
    <path d="M0-13v-4 M0 13v4 M-13 0h-4 M13 0h4 M-9-9l-3-3 M9 9l3 3 M9-9l3-3 M-9 9l-3 3" />
  </>
);
export const BACKPACK = <path d="M4 10c0-6 4-10 10-10s10 4 10 10v22H4z M9 0V-3h10V0 M9 20h10v8H9z" />;
export const APPLE = <path d="M10 6c-4-3-10-1-10 6 0 7 5 14 10 12 5 2 10-5 10-12 0-7-6-9-10-6z M10 6c0-3 1-5 3-6 M12 3c2-1 5-1 6 1" />;
export const PENCIL = <path d="M0 0h30v8H0z M30 0l7 4-7 4 M0 0v8" />;
export const PLANE = <path d="M0 10L28 0 20 26 13 15z M13 15L28 0" />;

/** All the doodles, laid out on one tile that repeats. */
function Tile() {
  return (
    <g {...stroke}>
      <g transform="translate(14 14) rotate(-25)">{CRAYON}</g>
      <g transform="translate(70 10)">{ABC_BLOCK}</g>
      <g transform="translate(118 8)">{STAR}</g>
      <g transform="translate(176 22)">{SUN}</g>
      <g transform="translate(20 66)">{BACKPACK}</g>
      <g transform="translate(82 74)">{APPLE}</g>
      <g transform="translate(128 98) rotate(-35)">{PENCIL}</g>
      <g transform="translate(178 74)">{PLANE}</g>
    </g>
  );
}

/** The doodles repeated to fill whatever box it sits in. Decoration only. */
export function DoodlePattern({ id, opacity, className = "" }: { id: string; opacity: number; className?: string }) {
  return (
    <svg className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden="true">
      <defs>
        <pattern id={id} width="220" height="120" patternUnits="userSpaceOnUse">
          <Tile />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </svg>
  );
}

/** A backpack with a pencil, crayon and stars: for empty screens. */
export function EmptyBagDoodle({ className = "" }: DoodleProps) {
  return (
    <svg viewBox="0 0 140 80" className={className} aria-hidden="true">
      <g {...stroke} strokeWidth={2.5}>
        <g transform="translate(55 20) scale(1.4)">{BACKPACK}</g>
        <g transform="translate(14 58) rotate(-30)">{PENCIL}</g>
        <g transform="translate(96 46) rotate(20)">{CRAYON}</g>
        <g transform="translate(18 8) scale(0.7)">{STAR}</g>
        <g transform="translate(112 14) scale(0.8)">{SUN}</g>
      </g>
    </svg>
  );
}

/** A star and a sun: for "all caught up". */
export function HappyDoodle({ className = "" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 40" className={className} aria-hidden="true">
      <g {...stroke}>
        <g transform="translate(4 12)">{STAR}</g>
        <g transform="translate(46 18) scale(0.9)">{SUN}</g>
      </g>
    </svg>
  );
}

/** One doodle in a 36px circle, for the "How Bellara works" steps. */
export function StepDoodle({ which }: { which: "plane" | "backpack" | "star" }) {
  const shape = which === "plane" ? PLANE : which === "backpack" ? BACKPACK : STAR;
  const box = which === "plane" ? "-2 -2 32 30" : which === "backpack" ? "0 -5 28 39" : "-2 -2 28 26";
  return (
    <svg viewBox={box} className="size-5" aria-hidden="true">
      <g {...stroke} strokeWidth={2.4}>
        {shape}
      </g>
    </svg>
  );
}
