/** «Что? Где? Когда?» round-table rules: sectors, scoring, the spinning top. Pure, no React. */
import { BLACK_BOX, BLITZ_ID, QUESTIONS, checkBlackBox, checkBlitz, checkQuestion } from "./puzzles";

export type SectorKind = "envelope" | "box" | "blitz";
export interface Sector {
  id: string;
  kind: SectorKind;
  label: string;
  icon: string;
}

/** Clockwise from the top of the table. Six sectors, game to six. */
export const SECTORS: Sector[] = [
  { id: QUESTIONS[0].id, kind: "envelope", label: "Nº1", icon: "✉️" },
  { id: QUESTIONS[1].id, kind: "envelope", label: "Nº2", icon: "✉️" },
  { id: BLACK_BOX.id, kind: "box", label: "Чёрный ящик", icon: "⬛" },
  { id: QUESTIONS[2].id, kind: "envelope", label: "Nº3", icon: "✉️" },
  { id: QUESTIONS[3].id, kind: "envelope", label: "Nº4", icon: "✉️" },
  { id: BLITZ_ID, kind: "blitz", label: "Блиц", icon: "⚡" },
];
export const WIN_SCORE = 6;
export const SECTOR_DEG = 360 / SECTORS.length;

/** What the round table remembers about a sector. */
export interface SectorRecord {
  /** the final, accepted answer (string / spot id / string[] for blitz) */
  answer?: unknown;
  /** the viewers took the point (first answer wrong or the gong rang first) */
  viewers?: boolean;
}
export type Records = Record<string, SectorRecord | undefined>;

export const sectorById = (id: string) => SECTORS.find((s) => s.id === id);

export function isAnswered(id: string, rec: SectorRecord | undefined): boolean {
  if (!rec || !("answer" in rec)) return false;
  const s = sectorById(id);
  if (!s) return false;
  if (s.kind === "box") return checkBlackBox(rec.answer);
  if (s.kind === "blitz") return checkBlitz(rec.answer);
  const q = QUESTIONS.find((x) => x.id === id);
  return !!q && checkQuestion(q, rec.answer);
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

export function allAnswered(records: Records): boolean {
  return SECTORS.every((s) => isAnswered(s.id, records[s.id]));
}

export function gameOver(records: Records): boolean {
  return allAnswered(records) || score(records).experts >= WIN_SCORE;
}

/** Sectors the top can land on: not yet played, and (for envelopes) already found in the flat. */
export function availableSectors(records: Records, foundEnvelopes: string[]): string[] {
  return SECTORS.filter((s) => !isAnswered(s.id, records[s.id]) && (s.kind !== "envelope" || foundEnvelopes.includes(s.id))).map((s) => s.id);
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
