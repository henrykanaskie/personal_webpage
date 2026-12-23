// ─── The visitor's theme ────────────────────────────────────────────────────
// The site follows the system theme. A choice made with the toggle is kept only
// while it differs from the system's, so choosing the system's theme again, or
// the system changing, goes back to following it. The boot script in
// app/layout.tsx reads the same key before the first paint.

export const THEME_KEY = "theme";

export function rememberTheme(dark: boolean) {
  try {
    if (dark === window.matchMedia("(prefers-color-scheme: dark)").matches) localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  } catch {
    // Storage blocked: the toggle still works for this page view
  }
}

export function startsDark(): boolean {
  let chosen: string | null = null;
  try {
    chosen = localStorage.getItem(THEME_KEY);
  } catch {
    // Storage blocked: follow the system
  }
  return chosen ? chosen === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
}
