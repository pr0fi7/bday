/**
 * Stage 1 — tennis duel vs the sand-dragon. Pure rules, shared by the UI and validate.ts.
 *
 * The court has 3 lanes (0 = left, 1 = centre, 2 = right) on the dragon's side.
 * Before every shot the dragon stands in a lane and its tail may point left/right: when you swing,
 * it LEAPS all the way to the side its tail points (calm tail = it stays). Each shot = aim lane + swing
 * timing (0..100 meter). The "aha": a dragon in the left lane wagging ➡ will be on the RIGHT — so hit LEFT,
 * right where it stands now.
 *  - timing outside the green zone (tighter after the 2 warm-up points) → ball OUT → dragon's point
 *  - aim == lane the dragon lands in → SMASH back → dragon's point
 *  - aim one lane away (only possible when it lands in the centre) → it returns a LOB → rally continues
 *    (dragon now stranded in your aim lane)
 *  - aim two lanes away → clean WINNER → Valeria's point
 * Scoring is real tennis: 0-15-30-40, deuce, advantage, game.
 */

export type Lane = 0 | 1 | 2;
export type Tail = -1 | 0 | 1;
export interface Pose {
  at: Lane;
  tail: Tail;
}
export interface Shot {
  aim: Lane;
  /** swing meter position 0..100 at the moment of the tap */
  t: number;
}
export type ShotResult = "out" | "smash" | "lob" | "winner";
export type Side = "V" | "D";

/** Green zone of the swing meter. Wide during the two warm-up points, tighter once the dragon gets serious. */
export const SWEET_WARMUP: [number, number] = [30, 70];
export const SWEET_MATCH: [number, number] = [34, 66];
export function sweetFor(point: number): [number, number] {
  return point < 2 ? SWEET_WARMUP : SWEET_MATCH;
}
/** Shots per point after which the exhausted dragon flops into the pool (point to Valeria). Safety valve. */
export const MAX_RALLY = 6;

/** Small deterministic integer hash → [0,1). */
function hash01(...n: number[]): number {
  let h = 2166136261 >>> 0;
  for (const x of n) {
    h ^= (x + 0x9e3779b9) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Dragon's pose before shot `shot` of point `point` in game `game`.
 * `prevAim` is the lane of the previous lob in this point (the dragon ran there), or null at the serve.
 * The first two points of every game the tail stays calm (tutorial); afterwards it starts lunging.
 */
export function poseFor(game: number, point: number, shot: number, prevAim: Lane | null): Pose {
  const at: Lane = prevAim ?? (Math.floor(hash01(game, point, 7) * 3) as Lane);
  if (point < 2) return { at, tail: 0 };
  const r = hash01(game, point, shot, 31);
  // Serve: from a side lane it usually lunges back to the centre. After a lob it is stranded and
  // only sometimes scrambles back to the centre, so a well-placed lob usually sets up the winner.
  const options: Tail[] =
    at === 1 ? [-1, 1, 0] : shot === 0 ? (at === 0 ? [0, 1, 1] : [0, -1, -1]) : at === 0 ? [0, 0, 1] : [0, 0, -1];
  return { at, tail: options[Math.floor(r * options.length)] };
}

/** Where the dragon lands: a wagging tail means it LEAPS all the way to that side line; a calm tail = it stays. */
export function lungeLane(p: Pose): Lane {
  return p.tail === 0 ? p.at : p.tail < 0 ? 0 : 2;
}

export function inSweet(t: number, point = 0): boolean {
  const [lo, hi] = sweetFor(point);
  return Number.isFinite(t) && t >= lo && t <= hi;
}

export function shotResult(pose: Pose, shot: Shot, point = 0): ShotResult {
  if (!inSweet(shot.t, point)) return "out";
  const d = Math.abs(shot.aim - lungeLane(pose));
  return d === 0 ? "smash" : d === 1 ? "lob" : "winner";
}

/** Who wins a point given the shot result that ended it (null = rally continues). */
export function pointWinner(r: ShotResult, rallyLen: number): Side | null {
  if (r === "winner") return "V";
  if (r === "out" || r === "smash") return "D";
  return rallyLen >= MAX_RALLY ? "V" : null;
}

const CALLS = ["0", "15", "30", "40"];

export interface Score {
  v: number;
  d: number;
  winner: Side | null;
  /** Umpire call, e.g. "15–30", "Deuce", "Advantage Valeria", "Game Valeria" */
  call: string;
}

export function score(points: Side[]): Score {
  let v = 0;
  let d = 0;
  let winner: Side | null = null;
  for (const p of points) {
    if (winner) break;
    if (p === "V") v++;
    else d++;
    if (v >= 4 && v - d >= 2) winner = "V";
    if (d >= 4 && d - v >= 2) winner = "D";
  }
  let call: string;
  if (winner) call = winner === "V" ? "Game Valeria" : "Game Dragon";
  else if (v >= 3 && d >= 3) call = v === d ? "Deuce" : v > d ? "Advantage Valeria" : "Advantage Dragon";
  else call = `${CALLS[v]}–${CALLS[d]}`;
  return { v, d, winner, call };
}

/** Replays one game from its shot log. Returns the point winners, or an error. */
export function replayGame(game: number, points: Shot[][]): { ok: true; winners: Side[] } | { ok: false; reason: string } {
  const winners: Side[] = [];
  for (let p = 0; p < points.length; p++) {
    const shots = points[p];
    if (!Array.isArray(shots) || shots.length === 0) return { ok: false, reason: `Point ${p + 1} has no shots.` };
    let prev: Lane | null = null;
    let w: Side | null = null;
    for (let s = 0; s < shots.length; s++) {
      const sh = shots[s];
      if (!sh || ![0, 1, 2].includes(sh.aim) || typeof sh.t !== "number") return { ok: false, reason: `Point ${p + 1}: malformed shot.` };
      if (w) return { ok: false, reason: `Point ${p + 1}: shots after the point was over.` };
      const pose = poseFor(game, p, s, prev);
      const r = shotResult(pose, sh, p);
      w = pointWinner(r, s + 1);
      prev = sh.aim;
    }
    if (!w) return { ok: false, reason: `Point ${p + 1} never finished.` };
    winners.push(w);
    if (score(winners).winner && p !== points.length - 1) return { ok: false, reason: "Points recorded after the game ended." };
  }
  return { ok: true, winners };
}
