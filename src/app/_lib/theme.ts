// Appearance: System (follow the phone), Light or Dark. The choice lives in this browser only.

export const THEME_CHOICES = ["system", "light", "dark"] as const;
export type ThemeChoice = (typeof THEME_CHOICES)[number];

export const THEME_STORAGE_KEY = "theme";
// Fired on window after the choice changes in this tab ("storage" covers other tabs).
export const THEME_CHANGE_EVENT = "theme-change";

// Anything unknown in storage, or nothing at all, means System.
export function parseThemeChoice(value: unknown): ThemeChoice {
  return THEME_CHOICES.find((choice) => choice === value) ?? "system";
}

// Status bar colours, matching each mode's header.
const STATUS_BAR = { light: "#ffffff", dark: "#0a0a0a" } as const;

/*
 * Runs in <head> before the first paint, so a dark page never flashes white. It works out
 * the theme (the choice, or the phone's setting for System), sets data-theme on <html>, and
 * sets the status bar colour. It owns that theme-color tag itself: tags React renders can be
 * re-rendered over, and a media-query pair can only follow the phone, not the choice. It
 * re-runs when the choice changes, in this tab or another, and when the phone switches mode.
 * Plain ES5, no imports: it runs before React.
 */
export const themeScript = `(function () {
  var root = document.documentElement;
  var dark = window.matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    var choice = null;
    try { choice = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)}); } catch (e) {}
    var isDark = choice === "dark" || (choice !== "light" && dark.matches);
    root.dataset.theme = isDark ? "dark" : "light";
    var color = isDark ? ${JSON.stringify(STATUS_BAR.dark)} : ${JSON.stringify(STATUS_BAR.light)};
    var meta = document.getElementById("theme-color");
    if (!meta) {
      meta = document.createElement("meta");
      meta.id = "theme-color";
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", color);
  }
  apply();
  dark.addEventListener("change", apply);
  window.addEventListener("storage", apply);
  window.addEventListener(${JSON.stringify(THEME_CHANGE_EVENT)}, apply);
})();`;
