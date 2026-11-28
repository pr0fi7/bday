/** «Что? Где? Когда?» round-table rules: sectors, scoring, the spinning top. Pure, no React. */
import {
  BLACK_BOX,
  BLITZ_ID,
  ENVELOPES,
  checkBlackBox,
  checkBlitz,
  checkQuestion,
  envelopeById,
  questionById,
  validBlitzDraw,
} from "./puzzles";

export type SectorKind = "envelope" | "box" | "blitz";
export interface Sector {
  id: string;
  kind: SectorKind;
  label: string;
  icon: string;
}

/** Clockwise from the top of the table. Six sectors, game to six. */
export const SECTORS: Sector[] = [
  { id: ENVELOPES[0].id, kind: "envelope", label: "Nº1", icon: "✉️" },
  { id: ENVELOPES[1].id, kind: "envelope", label: "Nº2", icon: "✉️" },
  { id: BLACK_BOX.id, kind: "box", label: "Чёрный ящик", icon: "⬛" },
  { id: ENVELOPES[2].id, kind: "envelope", label: "Nº3", icon: "✉️" },
  { id: ENVELOPES[3].id, kind: "envelope", label: "Nº4", icon: "✉️" },
  { id: BLITZ_ID, kind: "blitz", label: "Блиц", icon: "⚡" },
];
export const WIN_SCORE = 6;
export const SECTOR_DEG = 360 / SECTORS.length;
export const BOX_INDEX = SECTORS.findIndex((s) => s.kind === "box");
/** The Чёрный ящик is guaranteed to come up by this spin at the latest. */
export const BOX_BY_SPIN = 3;

/** What the round table remembers about a sector. A record exists from the moment the top lands on it. */
export interface SectorRecord {
  /** envelope: the drawn question id */
  q?: string;
  /** blitz: the three drawn question ids */
  qs?: string[];
  /** the accepted answer (envelope: string · box: spot id · blitz: string[] in order) */
  answer?: unknown;
  /** the viewers took the point (wrong first answer, the gong, or a lost blitz) */
  viewers?: boolean;
}
export type Records = Record<string, SectorRecord | undefined>;

export const sectorById = (id: string) => SECTORS.find((s) => s.id === id);

/** The envelope's drawn question, if it is a real question of the envelope's theme. */
export function envelopeQuestion(id: string, rec: SectorRecord | undefined) {
  const env = envelopeById(id);
  const q = questionById(rec?.q);
  return env && q && q.theme === env.theme ? q : undefined;
}

/** Solved: envelope/box answered right (its contents are won); blitz won. */
export function isAnswered(id: string, rec: SectorRecord | undefined): boolean {
  if (!rec || !("answer" in rec)) return false;
  const s = sectorById(id);
  if (!s) return false;
  if (s.kind === "box") return checkBlackBox(rec.answer);
  if (s.kind === "blitz") return checkBlitz(rec.qs, rec.answer);
  const q = envelopeQuestion(id, rec);
  return !!q && checkQuestion(q, rec.answer);
}

/**
 * Closed: the sector is off the table. Envelopes and the box close only once solved (their contents are
 * needed); the blitz is strict — it also closes when lost (viewers' point, no second chance).
 */
export function isClosed(id: string, rec: SectorRecord | undefined): boolean {
  if (isAnswered(id, rec)) return true;
  return sectorById(id)?.kind === "blitz" && !!rec?.viewers && validBlitzDraw(rec.qs);
}

export function score(records: Records): { experts: number; viewers: number } {
  let experts = 0, viewers = 0;
  for (const s of SECTORS) {
    const r = records[s.id];
    if (r?.viewers) viewers++;
    else if (isAnswered(s.id, r)) experts++;
  }
  return { experts, viewers };
}

export function allClosed(records: Records): boolean {
  return SECTORS.every((s) => isClosed(s.id, records[s.id]));
}

/** Every sector is played — including, always, the Чёрный ящик and the Блиц. */
export function gameOver(records: Records): boolean {
  return allClosed(records);
}

/** Sectors the top can land on: not yet played, and (for envelopes) already found in the flat. */
export function availableSectors(records: Records, foundEnvelopes: string[]): string[] {
  return SECTORS.filter((s) => !records[s.id] && (s.kind !== "envelope" || foundEnvelopes.includes(s.id))).map((s) => s.id);
}

/** How many sectors the top has already landed on this game. */
export const spinsPlayed = (records: Records) => SECTORS.filter((s) => !!records[s.id]).length;

/**
 * The Чёрный ящик always comes up, and never as an afterthought: if the top hasn't landed on it
 * during the first BOX_BY_SPIN − 1 spins, the next spin is steered onto it.
 */
export function forcedSector(records: Records, available: string[]): number | null {
  if (records[BLACK_BOX.id] || !available.includes(BLACK_BOX.id)) return null;
  return spinsPlayed(records) >= BOX_BY_SPIN - 1 ? BOX_INDEX : null;
}

export const normAngle = (a: number) => ((a % 360) + 360) % 360;

/** Index of the sector the arrow points at (0° = up, clockwise; each sector centred on i·60°). */
export function sectorAt(angle: number): number {
  return Math.floor((normAngle(angle) + SECTOR_DEG / 2) / SECTOR_DEG) % SECTORS.length;
}

/** ЧГК rule: if the arrow points at a played/empty sector, the next one clockwise is played. */
export function resolveSector(index: number, available: string[]): number | null {
  for (let k = 0; k < SECTORS.length; k++) {
    const i = (index + k) % SECTORS.length;
    if (available.includes(SECTORS[i].id)) return i;
  }
  return null;
}

/** Smallest clockwise rotation from `angle` that points exactly at the centre of sector `index`. */
export function angleToSector(angle: number, index: number): number {
  const target = index * SECTOR_DEG;
  const delta = normAngle(target - normAngle(angle));
  return angle + delta;
}

/**
 * Friction model of the spinning top: angular speed decays exponentially, ω(t) = ω0·e^(−t/τ).
 * θ(t) = θ0 + ω0·τ·(1 − e^(−t/τ)). The top "stops" once ω < STOP_SPEED.
 */
export const SPIN_TAU = 0.6; // seconds — a button spin settles in ~2.5 s (no dead waiting)
export const STOP_SPEED = 18; // deg/s
export function spinAngle(theta0: number, omega0: number, t: number, tau = SPIN_TAU): number {
  return theta0 + omega0 * tau * (1 - Math.exp(-t / tau));
}
export function spinDuration(omega0: number, tau = SPIN_TAU): number {
  const w = Math.abs(omega0);
  return w <= STOP_SPEED ? 0 : tau * Math.log(w / STOP_SPEED);
}
export function spinRest(theta0: number, omega0: number, tau = SPIN_TAU): number {
  return spinAngle(theta0, omega0, spinDuration(omega0, tau), tau);
}

/**
 * Nudge a launch speed so the top comes to rest inside sector `index` (at `offset`° from its centre).
 * The rest angle is linear in ω (θ_rest = θ0 + τ·(ω − sign(ω)·STOP_SPEED)), so the correction is exact and
 * small (< 180° of travel), keeping the flick's direction and feel. Result stays within [minW, maxW].
 */
export function steerOmega(theta0: number, omega: number, index: number, offset = 0, minW = 600, maxW = 2400, tau = SPIN_TAU): number {
  const dir = omega < 0 ? -1 : 1;
  const rest = spinRest(theta0, omega, tau);
  let d = normAngle(index * SECTOR_DEG + offset - rest); // 0..360
  if (d > 180) d -= 360; // shortest correction
  let w = omega + d / tau;
  // keep the speed believable: wrap a whole turn if the correction pushed it out of range
  if (Math.abs(w) < minW || Math.sign(w) !== dir) w += (dir * 360) / tau;
  if (Math.abs(w) > maxW) w -= (dir * 360) / tau;
  return w;
}
