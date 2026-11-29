/** Photo-timeline logic: approximate dates via explicit sort keys. Pure. */
import type { Memory } from "./content";

/** Correct chronological order, oldest → newest (stable for ties). */
export function correctOrder(memories: Memory[]): string[] {
  return memories
    .map((m, i) => ({ id: m.id, k: m.sortKey, i }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map((x) => x.id);
}

/** True if `order` is a permutation of the memory ids in non-decreasing sortKey order. */
export function isOrderCorrect(memories: Memory[], order: unknown): boolean {
  if (!Array.isArray(order) || order.length !== memories.length) return false;
  const byId = new Map(memories.map((m) => [m.id, m]));
  const seen = new Set<string>();
  let prev = -Infinity;
  for (const id of order) {
    if (typeof id !== "string" || seen.has(id)) return false;
    const m = byId.get(id);
    if (!m || !Number.isFinite(m.sortKey)) return false;
    seen.add(id);
    if (m.sortKey < prev) return false;
    prev = m.sortKey;
  }
  return true;
}

/** Tap-to-order: tapping an unplaced photo appends it; tapping a placed one takes it back off the string. */
export function tapOrder(order: string[], id: string): string[] {
  const i = order.indexOf(id);
  return i === -1 ? [...order, id] : order.filter((x) => x !== id);
}
