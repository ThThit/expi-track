import type { ReactNode } from "react";
import type { CategoryName } from "@/app/(app)/_data/sample-expenses";

// One hue per category. The values live in globals.css (--cat-*), with a light and a dark
// step of the dataviz reference palette, validated colourblind-safe in this order.
// fg: the icon on its tile · bg: the soft tile · solid: bars and swatches.
export const CATEGORY_COLORS: Record<CategoryName, { fg: string; bg: string; solid: string }> = {
  Transport: { fg: "var(--cat-transport-fg)", bg: "var(--cat-transport-bg)", solid: "var(--cat-transport)" },
  Food: { fg: "var(--cat-food-fg)", bg: "var(--cat-food-bg)", solid: "var(--cat-food)" },
  Travel: { fg: "var(--cat-travel-fg)", bg: "var(--cat-travel-bg)", solid: "var(--cat-travel)" },
  Bills: { fg: "var(--cat-bills-fg)", bg: "var(--cat-bills-bg)", solid: "var(--cat-bills)" },
  Shopping: { fg: "var(--cat-shopping-fg)", bg: "var(--cat-shopping-bg)", solid: "var(--cat-shopping)" },
  Health: { fg: "var(--cat-health-fg)", bg: "var(--cat-health-bg)", solid: "var(--cat-health)" },
  Fun: { fg: "var(--cat-fun-fg)", bg: "var(--cat-fun-bg)", solid: "var(--cat-fun)" },
  Other: { fg: "var(--cat-other-fg)", bg: "var(--cat-other-bg)", solid: "var(--cat-other)" },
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
