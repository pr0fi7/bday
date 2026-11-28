/**
 * Chart drawing tools (pure data + geometry), TradingView style.
 * Points are stored in chart space: `i` = bar index (logical index on the time scale, may be
 * fractional or beyond the last bar) and `price`. The overlay converts them to pixels with the
 * chart's coordinate API on every scroll / zoom / resize.
 */
import { FIB_LEVELS } from "./data";

export type Tool = "cursor" | "trend" | "hline" | "fib";
export interface ChartPoint {
  i: number;
  price: number;
}
export type Drawing =
  | { id: string; kind: "trend"; a: ChartPoint; b: ChartPoint }
  | { id: string; kind: "fib"; a: ChartPoint; b: ChartPoint }
  | { id: string; kind: "hline"; a: ChartPoint };

/** clicks needed to finish a drawing with this tool */
export const CLICKS: Record<Exclude<Tool, "cursor">, number> = { trend: 2, hline: 1, fib: 2 };

/**
 * Fibonacci retracement, TradingView convention: the FIRST click is level 1 (100%),
 * the SECOND click is level 0. price(r) = b + (a − b) × r.
 */
export function fibLevels(a: ChartPoint, b: ChartPoint): { r: number; price: number }[] {
  return FIB_LEVELS.map((r) => ({ r, price: b.price + (a.price - b.price) * r }));
}

export function makeDrawing(tool: Exclude<Tool, "cursor">, pts: ChartPoint[], id: string): Drawing | null {
  if (pts.length < CLICKS[tool]) return null;
  if (tool === "hline") return { id, kind: "hline", a: pts[0] };
  return { id, kind: tool, a: pts[0], b: pts[1] };
}

/** distance from p to segment ab (pixels) — used for tap-to-select on touch screens */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax,
    dy = by - ay;
  const L2 = dx * dx + dy * dy;
  const t = L2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L2));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export const fibLabel = (r: number) => (r === 0 || r === 1 ? String(r) : (r * 100).toFixed(1).replace(/\.0$/, "") + "%");
