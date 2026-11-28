/** Photo-timeline logic: parse dates, derive the correct order and the metadata clues. Pure. */
import type { Memory } from "./content";

export interface Parsed {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
}

export function parseDate(s: string): Parsed | null {
  const m = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?\s*$/.exec(s ?? "");
  if (!m) return null;
  return { y: +m[1], mo: +m[2], d: +m[3], h: m[4] ? +m[4] : 12, mi: m[5] ? +m[5] : 0 };
}

export function sortKey(m: Memory): number {
  const p = parseDate(m.date);
  if (!p) return Number.MAX_SAFE_INTEGER; // unparseable dates sort last (organizer typo safety)
  return (((p.y * 100 + p.mo) * 100 + p.d) * 100 + p.h) * 100 + p.mi;
}

/** Correct chronological order (stable for ties). */
export function correctOrder(memories: Memory[]): string[] {
  return memories
    .map((m, i) => ({ id: m.id, k: sortKey(m), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.id);
}

/** True if `order` is a permutation of the memory ids in non-decreasing date order (ties accept either order). */
export function isOrderCorrect(memories: Memory[], order: unknown): boolean {
  if (!Array.isArray(order) || order.length !== memories.length) return false;
  const byId = new Map(memories.map((m) => [m.id, m]));
  const seen = new Set<string>();
  let prev = -Infinity;
  for (const id of order) {
    if (typeof id !== "string" || seen.has(id)) return false;
    const m = byId.get(id);
    if (!m) return false;
    seen.add(id);
    const k = sortKey(m);
    if (k < prev) return false;
    prev = k;
  }
  return true;
}

/** Starting arrangement: content order, but never already solved. */
export function initialOrder(memories: Memory[]): string[] {
  const ids = memories.map((m) => m.id);
  if (!isOrderCorrect(memories, ids)) return ids;
  const rev = [...ids].reverse();
  if (!isOrderCorrect(memories, rev)) return rev;
  return [...ids.slice(1), ids[0]];
}

export function swap<T>(arr: T[], i: number, j: number): T[] {
  const a = [...arr];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
}

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const pad = (n: number) => String(n).padStart(2, "0");

export function season(mo: number): { name: string; icon: string } {
  if (mo === 12 || mo <= 2) return { name: "Winter", icon: "❄️" };
  if (mo <= 5) return { name: "Spring", icon: "🌸" };
  if (mo <= 8) return { name: "Summer", icon: "☀️" };
  return { name: "Autumn", icon: "🍂" };
}

export interface PhotoClues {
  /** Camera EXIF line with one part water-damaged. */
  exif: string;
  /** Ticket stub that restores exactly the damaged part, in a different format. */
  stub: string;
  season: string;
}

/**
 * Each photo's EXIF stamp has a smudged part; its ticket stub carries that part in another format.
 * Variant chosen by the memory's position in the content file, so edits keep every card solvable.
 */
export function photoClues(m: Memory, index: number): PhotoClues {
  const p = parseDate(m.date);
  if (!p) return { exif: "DateTimeOriginal: ▒▒▒▒:▒▒:▒▒ ▒▒:▒▒", stub: m.ticketKind, season: "unknown" };
  const s = season(p.mo);
  const Y = String(p.y), M = pad(p.mo), D = pad(p.d), T = `${pad(p.h)}:${pad(p.mi)}`;
  switch (index % 4) {
    case 0:
      return { exif: `${Y.slice(0, 2)}▒▒:${M}:${D} ${T}`, stub: `${m.ticketKind} · valid ${D} ${MONTHS[p.mo - 1]} '${Y.slice(2)}`, season: `${s.icon} ${s.name}` };
    case 1:
      return { exif: `${Y}:▒▒:${D} ${T}`, stub: `${m.ticketKind} · ${MONTHS[p.mo - 1]} ${p.d}`, season: `${s.icon} ${s.name}` };
    case 2:
      return { exif: `${Y}:${M}:▒▒ ▒▒:▒▒`, stub: `${m.ticketKind} · day ${p.d}, ${T}`, season: `${s.icon} ${s.name}` };
    default:
      return { exif: `▒▒▒${Y.slice(3)}:${M}:${D} ${T}`, stub: `${m.ticketKind} · printed ${pad(p.d)}.${M}.${Y}`, season: `${s.icon} ${s.name}` };
  }
}

export function stampDate(m: Memory): string {
  const p = parseDate(m.date);
  return p ? `${pad(p.d)} ${MONTHS[p.mo - 1]} ${p.y}` : m.date;
}
