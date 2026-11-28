/**
 * Procedural but deterministic terrain for the fictional "Murmeltal" exam sheet.
 * A smooth base relief (gaussian massifs) is corrected with a gaussian RBF so that the
 * terrain passes EXACTLY through every waypoint's spot height. Contours are extracted
 * with marching squares, so the drawn map is genuinely consistent with the data.
 */
import { MAP_H, MAP_W, PEAKS, SEGMENTS, WAYPOINTS, type Segment, type WaypointId } from "./data";

type Bump = [x: number, y: number, amp: number, sx: number, sy: number];

const BUMPS: Bump[] = [
  [1750, 450, 1000, 650, 520], // Hochjoch massif
  [2600, 2580, 400, 260, 230], // Murmelkopf (between Joch and Waldweg)
  [1900, 3950, 640, 520, 330], // Graukogel
  [3150, 3980, 560, 480, 320], // Steinmandl
  [2600, 3680, 180, 300, 180], // ridge Graukogel–Steinmandl with the Grauer Sattel
  [4050, 1250, 720, 520, 700], // Ostgrat
  [2900, 1250, 260, 420, 380], // shoulder NE of the Joch
  [300, 600, 380, 500, 600], // NW slope
];

function base(x: number, y: number): number {
  let h = 1400;
  for (const [bx, by, a, sx, sy] of BUMPS) {
    const dx = (x - bx) / sx;
    const dy = (y - by) / sy;
    h += a * Math.exp(-0.5 * (dx * dx + dy * dy));
  }
  // gentle valley trough running A → F
  h -= 40 * Math.exp(-0.5 * ((y - 2950) / 260) ** 2);
  return h;
}

const RBF_S = 380;
const ctrl = Object.values(WAYPOINTS).map((w) => ({ x: w.x, y: w.y, h: w.h }));

function kern(x1: number, y1: number, x2: number, y2: number) {
  const d2 = (x1 - x2) ** 2 + (y1 - y2) ** 2;
  return Math.exp(-d2 / (2 * RBF_S * RBF_S));
}

function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}

const weights = solve(
  ctrl.map((p) => ctrl.map((q) => kern(p.x, p.y, q.x, q.y))),
  ctrl.map((p) => p.h - base(p.x, p.y)),
);

export function heightAt(x: number, y: number): number {
  let h = base(x, y);
  for (let i = 0; i < ctrl.length; i++) h += weights[i] * kern(x, y, ctrl[i].x, ctrl[i].y);
  return h;
}

/* ------------------------------------------------------------------ grid + contours */

export const CELL = 40;
export const NX = Math.floor(MAP_W / CELL) + 1;
export const NY = Math.floor(MAP_H / CELL) + 1;

let gridCache: Float64Array | null = null;
export function heightGrid(): Float64Array {
  if (gridCache) return gridCache;
  const g = new Float64Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = heightAt(i * CELL, j * CELL);
  gridCache = g;
  return g;
}

export interface ContourLevel {
  level: number;
  index: boolean;
  /** SVG path data */
  d: string;
  /** label anchor candidates: [x, y, angleDeg] */
  labels: [number, number, number][];
}

export const CONTOUR_STEP = 20;

export function buildContours(): ContourLevel[] {
  const g = heightGrid();
  let min = Infinity;
  let max = -Infinity;
  for (const v of g) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const out: ContourLevel[] = [];
  for (let level = Math.ceil(min / CONTOUR_STEP) * CONTOUR_STEP; level <= max; level += CONTOUR_STEP) {
    const parts: string[] = [];
    const segs: [number, number, number, number][] = [];
    for (let j = 0; j < NY - 1; j++) {
      for (let i = 0; i < NX - 1; i++) {
        const v0 = g[j * NX + i];
        const v1 = g[j * NX + i + 1];
        const v2 = g[(j + 1) * NX + i + 1];
        const v3 = g[(j + 1) * NX + i];
        const c = (v0 > level ? 1 : 0) | (v1 > level ? 2 : 0) | (v2 > level ? 4 : 0) | (v3 > level ? 8 : 0);
        if (c === 0 || c === 15) continue;
        const x = i * CELL;
        const y = j * CELL;
        const lerp = (a: number, b: number) => (level - a) / (b - a);
        const top: [number, number] = [x + CELL * lerp(v0, v1), y];
        const right: [number, number] = [x + CELL, y + CELL * lerp(v1, v2)];
        const bottom: [number, number] = [x + CELL * lerp(v3, v2), y + CELL];
        const left: [number, number] = [x, y + CELL * lerp(v0, v3)];
        const pairs: [[number, number], [number, number]][] = [];
        switch (c) {
          case 1: case 14: pairs.push([left, top]); break;
          case 2: case 13: pairs.push([top, right]); break;
          case 3: case 12: pairs.push([left, right]); break;
          case 4: case 11: pairs.push([right, bottom]); break;
          case 6: case 9: pairs.push([top, bottom]); break;
          case 7: case 8: pairs.push([left, bottom]); break;
          case 5: pairs.push([left, top], [right, bottom]); break;
          case 10: pairs.push([top, right], [left, bottom]); break;
        }
        for (const [p, q] of pairs) {
          parts.push(`M${p[0].toFixed(0)} ${p[1].toFixed(0)}L${q[0].toFixed(0)} ${q[1].toFixed(0)}`);
          segs.push([p[0], p[1], q[0], q[1]]);
        }
      }
    }
    const index = level % 100 === 0;
    const labels: [number, number, number][] = [];
    if (index) {
      // pick well-separated label anchors away from the sheet edge
      for (let k = 0; k < segs.length; k += 7) {
        const [x1, y1, x2, y2] = segs[k];
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        if (mx < 250 || my < 250 || mx > MAP_W - 250 || my > MAP_H - 250) continue;
        if (labels.some(([lx, ly]) => Math.hypot(lx - mx, ly - my) < 1100)) continue;
        if (Object.values(WAYPOINTS).some((w) => Math.hypot(w.x - mx, w.y - my) < 260)) continue;
        let ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        if (ang > 90) ang -= 180;
        if (ang < -90) ang += 180;
        labels.push([mx, my, ang]);
      }
    }
    out.push({ level, index, d: parts.join(""), labels });
  }
  return out;
}

/* ------------------------------------------------------------------ trails */

function polyLen(pts: [number, number][]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}

function trailWithAmp(seg: Segment, amp: number): [number, number][] {
  const a = WAYPOINTS[seg.a];
  const b = WAYPOINTS[seg.b];
  const anchors: [number, number][] = [[a.x, a.y], ...(seg.via ?? []), [b.x, b.y]];
  const raw: [number, number][] = [];
  const N = 30;
  for (let k = 0; k < anchors.length - 1; k++) {
    const [x1, y1] = anchors[k];
    const [x2, y2] = anchors[k + 1];
    for (let s = 0; s < N; s++) raw.push([x1 + ((x2 - x1) * s) / N, y1 + ((y2 - y1) * s) / N]);
  }
  raw.push(anchors[anchors.length - 1]);
  const total = polyLen(raw);
  const out: [number, number][] = [];
  let acc = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) acc += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    const t = acc / total;
    const p = raw[Math.max(0, i - 1)];
    const q = raw[Math.min(raw.length - 1, i + 1)];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / len;
    const ny = (q[0] - p[0]) / len;
    const off = amp * Math.sin(Math.PI * seg.waves * t) * Math.sin(Math.PI * t) ** 0.5;
    out.push([raw[i][0] + nx * off, raw[i][1] + ny * off]);
  }
  return out;
}

/** Trail polyline whose length equals the official segment length (metres). */
function buildTrail(seg: Segment): [number, number][] {
  const target = seg.km * 1000;
  let lo = 0;
  let hi = 600;
  for (let it = 0; it < 60; it++) {
    const mid = (lo + hi) / 2;
    if (polyLen(trailWithAmp(seg, mid)) < target) lo = mid;
    else hi = mid;
  }
  return trailWithAmp(seg, (lo + hi) / 2);
}

export const TRAILS: Record<string, [number, number][]> = Object.fromEntries(SEGMENTS.map((s) => [s.id, buildTrail(s)]));

export function trailLengthM(id: string): number {
  return polyLen(TRAILS[id]);
}

/** Highest / lowest terrain along a trail (for consistency tests). */
export function trailProfile(id: string): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const [x, y] of TRAILS[id]) {
    const h = heightAt(x, y);
    min = Math.min(min, h);
    max = Math.max(max, h);
  }
  return { min, max };
}

/** Local terrain maxima near the named peaks → spot heights. */
export function peakSpots(): { name: string; x: number; y: number; h: number }[] {
  return PEAKS.map((p) => {
    let best = { x: p.x, y: p.y, h: heightAt(p.x, p.y) };
    for (let dy = -400; dy <= 400; dy += 20)
      for (let dx = -400; dx <= 400; dx += 20) {
        const x = Math.min(MAP_W - 60, Math.max(60, p.x + dx));
        const y = Math.min(MAP_H - 60, Math.max(60, p.y + dy));
        const h = heightAt(x, y);
        if (h > best.h) best = { x, y, h };
      }
    return { name: p.name, ...best, h: Math.round(best.h) };
  });
}

export function nearestPointOnPolyline(pts: [number, number][], x: number, y: number): number {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1];
    const [x2, y2] = pts[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const L2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L2));
    best = Math.min(best, Math.hypot(x1 + t * dx - x, y1 + t * dy - y));
  }
  return best;
}

export type { WaypointId };

/** Trail polyline oriented from → to (null if no trail). */
export function legPolyline(from: WaypointId, to: WaypointId): [number, number][] | null {
  const s = SEGMENTS.find((q) => (q.a === from && q.b === to) || (q.a === to && q.b === from));
  if (!s) return null;
  return s.a === from ? TRAILS[s.id] : [...TRAILS[s.id]].reverse();
}

/** Point at fraction f (0..1) of the polyline length. */
export function pointAlong(pts: [number, number][], f: number): [number, number] {
  const L = polyLen(pts);
  let target = Math.max(0, Math.min(1, f)) * L;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (target <= d) {
      const k = d ? target / d : 0;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k];
    }
    target -= d;
  }
  return pts[pts.length - 1];
}
