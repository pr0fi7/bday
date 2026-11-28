/**
 * Pixel-art sprite format.
 * - `rows`: one string per pixel row, one character per pixel. "." (or " ") = transparent.
 * - `palette`: maps each character to a CSS colour.
 * - `frames`: optional extra frames (same size as `rows`) for a 2–3 frame idle loop.
 * Keep this file dependency-free: sprite data is also imported by plain node scripts.
 */
export interface Sprite {
  label: string;
  palette: Record<string, string>;
  rows: string[];
  frames?: string[][];
  /** ms per frame for the idle loop (default 520) */
  fps?: number;
}
