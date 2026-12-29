/**
 * The categories every user starts with (CLAUDE.md), in the order the add form offers them.
 * Users can add their own; those look like Other.
 */
export const DEFAULT_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Fun",
  "Travel",
  "Other",
] as const;

export type DefaultCategory = (typeof DEFAULT_CATEGORIES)[number];

export function isDefaultCategory(name: string): name is DefaultCategory {
  return (DEFAULT_CATEGORIES as readonly string[]).includes(name);
}
