import type { ReactNode } from "react";
import type { CategoryName } from "@/app/(app)/_data/sample-expenses";

// One hue per category, from the dataviz reference palette, which passes colourblind checks
// when the hues sit next to each other in this order. "Other" is gray, the catch-all.
// fg: the icon on its tile · bg: the soft tile · solid: bars and swatches.
export const CATEGORY_COLORS: Record<CategoryName, { fg: string; bg: string; solid: string }> = {
  Transport: { fg: "#1a5fb4", bg: "#e8f1fc", solid: "#257de0" },
  Food: { fg: "#b4501c", bg: "#fef0e8", solid: "#f47230" },
  Travel: { fg: "#00785f", bg: "#e0f6f1", solid: "#00b894" },
  Bills: { fg: "#8a5d00", bg: "#fdf4dc", solid: "#f2a600" },
  Shopping: { fg: "#b8346c", bg: "#fdeef4", solid: "#ee7fac" },
  Health: { fg: "#006b12", bg: "#e2f3e5", solid: "#008a17" },
  Fun: { fg: "#5136c4", bg: "#eeeafc", solid: "#6a4ce2" },
  Other: { fg: "#4d4d4d", bg: "#f0f0f0", solid: "#a1a1a1" },
};

/** The fixed order the colours were validated in. The split bar always uses it. */
export const CATEGORY_COLOR_ORDER = Object.keys(CATEGORY_COLORS) as CategoryName[];

// Line icons on a soft rounded tile, like iOS settings rows.
const paths: Record<CategoryName, ReactNode> = {
  Food: (
    <>
      <path d="M2.5 8h11a5.5 5.5 0 0 1-11 0Z" />
      <path d="M6 5.5V3.5M10 5.5V3.5" />
    </>
  ),
  Transport: (
    <>
      <rect x="3" y="2.5" width="10" height="9.5" rx="2" />
      <path d="M3 8h10M5.5 14v-2M10.5 14v-2" />
    </>
  ),
  Shopping: (
    <>
      <path d="M3.5 5.5h9l-.7 8H4.2Z" />
      <path d="M6 5.5v-1a2 2 0 0 1 4 0v1" />
    </>
  ),
  Bills: (
    <>
      <path d="M4 2.5h8v11l-2-1.2-2 1.2-2-1.2-2 1.2Z" />
      <path d="M6 6h4M6 8.5h4" />
    </>
  ),
  Health: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5.5v5M5.5 8h5" />
    </>
  ),
  Fun: <path d="m8 2.5 1.7 3.5 3.8.5-2.8 2.6.7 3.8L8 11.1l-3.4 1.8.7-3.8-2.8-2.6 3.8-.5Z" />,
  Travel: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M2.5 8h11M8 2.5c2 2.2 2 8.8 0 11M8 2.5c-2 2.2-2 8.8 0 11" />
    </>
  ),
  Other: (
    <>
      <circle cx="4" cy="8" r="0.75" />
      <circle cx="8" cy="8" r="0.75" />
      <circle cx="12" cy="8" r="0.75" />
    </>
  ),
};

export function CategoryIcon({ category }: { category: CategoryName }) {
  const color = CATEGORY_COLORS[category];
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: color.bg, color: color.fg }}
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px]"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[18px]"
      >
        {paths[category]}
      </svg>
    </span>
  );
}
