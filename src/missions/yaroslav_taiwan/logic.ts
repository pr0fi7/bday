/** Pure game logic: map routing, timeline maths, evidence checking. */
import {
  CLIP_BY_ID,
  MAP_EDGES,
  MIN_CLIP_LEN,
  NODE_BY_ID,
  ROUTE_END,
  ROUTE_START,
  TARGET_ORDER,
  TARGET_TRANSITIONS,
  TARGET_TRIMS,
  TRANSITIONS,
  TRIM_TOLERANCE,
  type ClipId,
  type TransitionId,
} from "./data";

// ───────────────────────── MAP ─────────────────────────
export function neighbors(id: string): string[] {
  const out: string[] = [];
  for (const [a, b] of MAP_EDGES) {
    if (a === id) out.push(b);
    else if (b === id) out.push(a);
  }
  return out;
}

export function isEdge(a: string, b: string): boolean {
  return MAP_EDGES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

export type Turn = "left" | "right" | "straight" | "back";

function turnFromVectors(d1: { x: number; y: number }, d2: { x: number; y: number }): Turn {
  // Screen coordinates (y grows downward): positive cross product == clockwise == right turn.
  const cross = d1.x * d2.y - d1.y * d2.x;
  const dot = d1.x * d2.x + d1.y * d2.y;
  if (Math.abs(cross) < 1e-9) return dot > 0 ? "straight" : "back";
  return cross > 0 ? "right" : "left";
}

/** Turn taken at route[i] (needs a previous node, or an exit's facing direction for i=0). */
export function turnAt(route: readonly string[], i: number): Turn | null {
  const cur = NODE_BY_ID[route[i]];
  const next = NODE_BY_ID[route[i + 1]];
  if (!cur || !next) return null;
  let d1: { x: number; y: number };
  if (i === 0) {
    if (!cur.facing) return null;
    d1 = cur.facing;
  } else {
    const prev = NODE_BY_ID[route[i - 1]];
    if (!prev) return null;
    d1 = { x: cur.x - prev.x, y: cur.y - prev.y };
  }
  return turnFromVectors(d1, { x: next.x - cur.x, y: next.y - cur.y });
}

/** Whether a node may be appended to the route being drawn. */
export function canExtend(route: readonly string[], id: string): boolean {
  if (route.length === 0) return !!NODE_BY_ID[id]?.exit;
  const last = route[route.length - 1];
  if (last === ROUTE_END) return false;
  return isEdge(last, id) && !route.includes(id);
}

/** Returns null if the route satisfies the director's notes, else a reason. */
export function checkRoute(route: unknown): string | null {
  if (!Array.isArray(route) || route.length < 2 || !route.every((r) => typeof r === "string"))
    return "No route was scouted on the map.";
  const r = route as string[];
  if (!r.every((id) => NODE_BY_ID[id])) return "The route contains places that do not exist in Taipei (or anywhere).";
  if (new Set(r).size !== r.length) return "The route walks in circles. The crew is dizzy.";
  for (let i = 0; i + 1 < r.length; i++)
    if (!isEdge(r[i], r[i + 1])) return "The route teleports between streets. Budget does not cover teleportation.";
  if (r[0] !== ROUTE_START) return "The crew left the station through the wrong exit.";
  if (turnAt(r, 0) !== "right") return "Right after the exit, the crew turned the wrong way.";
  if (r.includes("tea")) return "The route passes the bubble-tea shop. The director stopped. Production halted for 40 minutes.";
  const iMarket = r.indexOf("market");
  const iTemple = r.findIndex((id) => NODE_BY_ID[id].landmark === "temple");
  if (iMarket < 0) return "The route never passes the night market.";
  if (iTemple < 0) return "The route never reaches the temple.";
  if (iTemple < iMarket) return "The temple came before the night market.";
  if (turnAt(r, iTemple) !== "left") return "At the temple the crew did not turn the way the notes say.";
  if (r[r.length - 1] !== ROUTE_END) return "The route does not end at the film studio.";
  return null;
}

// ───────────────────────── TIMELINE ─────────────────────────
export interface TimelineItem {
  uid: string;
  clipId: ClipId;
  in: number;
  out: number;
}

export const round1 = (v: number) => Math.round(v * 10) / 10;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function makeItem(clipId: ClipId, uid: string): TimelineItem {
  return { uid, clipId, in: 0, out: CLIP_BY_ID[clipId].duration };
}

export function itemLen(it: TimelineItem) {
  return Math.max(0, it.out - it.in);
}

export function setIn(it: TimelineItem, v: number): TimelineItem {
  return { ...it, in: round1(clamp(v, 0, it.out - MIN_CLIP_LEN)) };
}
export function setOut(it: TimelineItem, v: number): TimelineItem {
  return { ...it, out: round1(clamp(v, it.in + MIN_CLIP_LEN, CLIP_BY_ID[it.clipId].duration)) };
}

/** Inspector IN ("slip"): move the in-point and keep the shot's length (OUT follows, clamped to the source end). */
export function setInKeepLength(it: TimelineItem, v: number): TimelineItem {
  const dur = CLIP_BY_ID[it.clipId].duration;
  const len = itemLen(it);
  const inn = round1(clamp(v, 0, dur - MIN_CLIP_LEN));
  return { ...it, in: inn, out: round1(Math.min(dur, inn + len)) };
}

/** Inspector LENGTH: keep IN, set OUT = IN + length (clamped to the source; slides IN back if needed). */
export function setDuration(it: TimelineItem, len: number): TimelineItem {
  const dur = CLIP_BY_ID[it.clipId].duration;
  const L = round1(clamp(len, MIN_CLIP_LEN, dur));
  const inn = Math.min(it.in, round1(dur - L));
  return { ...it, in: round1(inn), out: round1(inn + L) };
}

export function moveItem<T>(arr: readonly T[], from: number, to: number): T[] {
  const a = arr.slice();
  if (from < 0 || from >= a.length) return a;
  const [x] = a.splice(from, 1);
  a.splice(clamp(to, 0, a.length), 0, x);
  return a;
}

/** Keeps the transitions list in sync with the clip count (length = clips - 1). */
export function syncTransitions(trs: readonly TransitionId[], n: number): TransitionId[] {
  const out = trs.slice(0, Math.max(0, n - 1));
  while (out.length < n - 1) out.push("cut");
  return out;
}

export function totalDuration(items: readonly TimelineItem[]) {
  return items.reduce((s, it) => s + itemLen(it), 0);
}

/** Locate sequence time T → clip index + local source time. */
export function locate(items: readonly TimelineItem[], T: number): { index: number; local: number; offset: number } | null {
  let acc = 0;
  for (let i = 0; i < items.length; i++) {
    const len = itemLen(items[i]);
    if (T < acc + len || i === items.length - 1) {
      const into = clamp(T - acc, 0, len);
      return { index: i, local: items[i].in + into, offset: into };
    }
    acc += len;
  }
  return null;
}

export function startOf(items: readonly TimelineItem[], index: number) {
  let acc = 0;
  for (let i = 0; i < index; i++) acc += itemLen(items[i]);
  return acc;
}

// ───────────────────────── EVIDENCE ─────────────────────────
export interface Evidence {
  route: string[];
  timeline: { clipId: string; in: number; out: number }[];
  transitions: string[];
}

const TRANSITION_IDS = new Set<string>(TRANSITIONS.map((t) => t.id));

export function checkEdit(e: Pick<Evidence, "timeline" | "transitions">): string | null {
  const tl = e.timeline;
  const trs = e.transitions;
  if (!Array.isArray(tl) || tl.length === 0) return "The timeline is empty. Bold artistic choice, but no.";
  for (const it of tl) {
    if (!it || typeof it !== "object") return "Corrupted timeline item.";
    const def = CLIP_BY_ID[it.clipId as ClipId];
    if (!def) return "Unknown clip on the timeline.";
    if (typeof it.in !== "number" || typeof it.out !== "number" || !isFinite(it.in) || !isFinite(it.out))
      return "Corrupted trim values.";
    if (it.in < -1e-6 || it.out > def.duration + 1e-6 || it.out - it.in < MIN_CLIP_LEN - 1e-6) return "A clip is trimmed outside its source media.";
  }
  if (!Array.isArray(trs) || trs.length !== tl.length - 1 || !trs.every((t) => typeof t === "string" && TRANSITION_IDS.has(t)))
    return "Transitions are corrupted.";
  if (tl.length > TARGET_ORDER.length) return "The sequence contains footage the notes never asked for.";
  if (tl.length < TARGET_ORDER.length) return "The sequence is missing shots — the notes describe more of the walk.";
  for (let i = 0; i < TARGET_ORDER.length; i++)
    if (tl[i].clipId !== TARGET_ORDER[i]) return `Shot ${i + 1} is not the shot the director's notes describe.`;
  for (let i = 0; i < TARGET_TRIMS.length; i++) {
    const t = TARGET_TRIMS[i];
    const len = tl[i].out - tl[i].in;
    if (t.in !== undefined && Math.abs(tl[i].in - t.in) > TRIM_TOLERANCE) return `Shot ${i + 1} starts at the wrong moment (check the in-point).`;
    if (Math.abs(len - t.duration) > TRIM_TOLERANCE) return `Shot ${i + 1} has the wrong length (${len.toFixed(1)}s).`;
  }
  if (trs.includes("star")) return "A Star Wipe was detected. The director has fainted.";
  for (let i = 0; i < TARGET_TRANSITIONS.length; i++)
    if (trs[i] !== TARGET_TRANSITIONS[i]) return `Transition ${i + 1} (between shots ${i + 1} and ${i + 2}) is not what the notes ask for.`;
  return null;
}
