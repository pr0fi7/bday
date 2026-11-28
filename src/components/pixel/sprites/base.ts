/**
 * Shared museum palette for all sprites. Spread it and override/add keys per sprite:
 *   palette: { ...BASE, r: "#c2412d" }
 * Conventions: k = outline (warm ink), w = highlight, s/S = skin light/shadow.
 */
export const BASE: Record<string, string> = {
  k: "#1a140e", // outline / ink
  K: "#3a2f24", // soft outline / deep shadow
  w: "#fbf4e2", // highlight / paper white
  W: "#d9ccb0", // paper shade
  g: "#8a7f70", // neutral grey
  G: "#5b5349", // dark grey
  s: "#f1c9a0", // skin
  S: "#c9946b", // skin shadow
  y: "#e9b949", // brass / gold
  Y: "#a77b23", // gold shadow
  r: "#c2412d", // stamp red
  R: "#7f2418", // red shadow
  b: "#3b5ea8", // ultramarine
  B: "#253a6b", // ultramarine shadow
  e: "#5f9e8f", // verdigris
  E: "#36695d", // verdigris shadow
  o: "#e07b39", // orange
  O: "#9c4a1c", // orange shadow
  n: "#8b5a35", // wood / brown
  N: "#5a3820", // wood shadow
};
