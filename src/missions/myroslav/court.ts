/**
 * Volleyball court model, overlap rule engine and the serve-receive puzzle (pure, no React).
 *
 * Coordinates are metres on OUR half of the court, seen from behind our own end line:
 *   x: 0 = left sideline … 9 = right sideline
 *   y: 0 = centre line (net) … 9 = end line
 * Piece positions are the players' FEET (overlap is judged by foot contact with the floor).
 *
 * Zones (rotational positions): 4 front-left, 3 front-middle, 2 front-right,
 *                               5 back-left,  6 back-middle,  1 back-right.
 */

export type BaseRole = "S" | "OH1" | "MB1" | "OPP" | "OH2" | "MB2";
export type Role = BaseRole | "L";
export type Zone = 1 | 2 | 3 | 4 | 5 | 6;
export interface Pt {
  x: number;
  y: number;
}

export const COURT = 9;
export const ATTACK_LINE = 3;
export const ZONES: Zone[] = [1, 2, 3, 4, 5, 6];
/** Lineup card, serving order I…VI (standard 5-1: setter opposite the opposite, OHs and MBs opposite each other). */
export const SERVING_ORDER: BaseRole[] = ["S", "OH1", "MB1", "OPP", "OH2", "MB2"];

export const ROLE_NAME: Record<Role, string> = {
  S: "Setter",
  OH1: "Outside 1",
  OH2: "Outside 2",
  MB1: "Middle 1",
  MB2: "Middle 2",
  OPP: "Opposite",
  L: "Libero",
};

/** Player traits. `pass` = reception skill 0..1, `power` = attack power 1..3. */
export interface Trait {
  nick: string;
  pass: number;
  power: number;
  blurb: string;
}
export const TRAITS: Record<Role, Trait> = {
  OH1: { nick: "The Cannon", pass: 0.3, power: 3, blurb: "Best attacker. Passes like a fridge." },
  OH2: { nick: "Velcro", pass: 0.9, power: 2, blurb: "Glue hands in reception. Smart, not scary." },
  L: { nick: "The Floor", pass: 0.95, power: 0, blurb: "Passes everything. Libero: can't attack above the net, block or serve." },
  MB1: { nick: "Lightning", pass: 0.3, power: 3, blurb: "Fastest quick in the league." },
  MB2: { nick: "The Wall", pass: 0.3, power: 2, blurb: "Blocks well. Attacks politely." },
  OPP: { nick: "Diesel", pass: 0.45, power: 1, blurb: "Huge arm, empty tank in set 5. Gets dug." },
  S: { nick: "The Brain", pass: 0.1, power: 1, blurb: "Sneaky dump when front row. Must NOT pass." },
};

export const ZONE_CENTER: Record<Zone, Pt> = {
  1: { x: 7.5, y: 6 },
  2: { x: 7.5, y: 1.5 },
  3: { x: 4.5, y: 1.5 },
  4: { x: 1.5, y: 1.5 },
  5: { x: 1.5, y: 6 },
  6: { x: 4.5, y: 6 },
};

export const isFrontZone = (z: Zone) => z === 2 || z === 3 || z === 4;

/** Zone of every base role when the setter (serving order I) stands in `setterZone`. */
export function rotationZones(setterZone: Zone): Record<BaseRole, Zone> {
  const out = {} as Record<BaseRole, Zone>;
  SERVING_ORDER.forEach((r, k) => {
    out[r] = ((((setterZone - 1 + k) % 6) + 6) % 6 + 1) as Zone;
  });
  return out;
}

/** Side-out rotation: everyone moves one zone clockwise (2→1, 1→6, 6→5 …), so the setter's zone goes 1→6→5→4→3→2. */
export const nextSetterZone = (z: Zone): Zone => (z === 1 ? 6 : ((z - 1) as Zone));

/** Who stands in zone 1 (= our server) for a rotation. */
export function serverRole(setterZone: Zone): BaseRole {
  const z = rotationZones(setterZone);
  return SERVING_ORDER.find((r) => z[r] === 1)!;
}

// ───────────────────────── overlap engine ─────────────────────────

export type FaultKind = "frontBack" | "leftRight" | "out";
export interface Fault {
  kind: FaultKind;
  a: Role;
  b?: Role;
  message: string;
}

/** Front zone → its back-row partner (back player must be farther from the net). */
export const FRONT_BACK_PAIRS: [Zone, Zone][] = [
  [4, 5],
  [3, 6],
  [2, 1],
];
/** [left, right] adjacent pairs inside a row. */
export const LEFT_RIGHT_PAIRS: [Zone, Zone][] = [
  [4, 3],
  [3, 2],
  [5, 6],
  [6, 1],
];

const fbJokes = [
  "The second referee is reaching for the whistle like it is the last varenyk on the plate.",
  "Replay confirms it. The AI is already writing a press release.",
  "That is not a formation, that is a queue at the Nova Poshta office.",
];
const lrJokes = [
  "They are doing a tango. Illegal tango.",
  "The line judge has removed his glasses in disbelief.",
  "Even the scoreboard is confused, and it is a lightbulb.",
];

const fmt = (r: Role, z: Zone) => `${r} (zone ${z})`;

/**
 * FIVB overlap check at the moment of the serve contact, judged by the feet. Under the FIVB 2025 rule change the
 * positional rule binds the RECEIVING team (the serving team may stand freely on its own court) — that is the
 * situation of this puzzle (we receive), and it is the classic rule for the receiving team anyway.
 */
export function checkOverlap(zones: Partial<Record<Role, Zone>>, pos: Partial<Record<Role, Pt>>): Fault[] {
  const byZone = new Map<Zone, Role>();
  (Object.keys(zones) as Role[]).forEach((r) => byZone.set(zones[r]!, r));
  const faults: Fault[] = [];
  const P = (z: Zone) => {
    const r = byZone.get(z);
    return r ? { r, p: pos[r] } : null;
  };
  for (const z of ZONES) {
    const e = P(z);
    if (!e || !e.p) continue;
    const { x, y } = e.p;
    if (!(x >= 0 && x <= COURT && y >= 0 && y <= COURT))
      faults.push({ kind: "out", a: e.r, message: `${fmt(e.r, z)} is outside the court. Spectating is not a position.` });
  }
  FRONT_BACK_PAIRS.forEach(([fz, bz], i) => {
    const f = P(fz),
      b = P(bz);
    if (!f?.p || !b?.p) return;
    if (!(b.p.y > f.p.y))
      faults.push({ kind: "frontBack", a: f.r, b: b.r, message: `OVERLAP! ${fmt(b.r, bz)} is not behind ${fmt(f.r, fz)}. ${fbJokes[i]}` });
  });
  LEFT_RIGHT_PAIRS.forEach(([lz, rz], i) => {
    const l = P(lz),
      r = P(rz);
    if (!l?.p || !r?.p) return;
    if (!(l.p.x < r.p.x))
      faults.push({ kind: "leftRight", a: l.r, b: r.r, message: `OVERLAP! ${fmt(l.r, lz)} must stay left of ${fmt(r.r, rz)}. ${lrJokes[i % lrJokes.length]}` });
  });
  return faults;
}

// ───────────────────────── the serve-receive puzzle ─────────────────────────

/** 14:14 in set 5, we receive with the setter in zone 1. */
export const PUZZLE_SETTER_ZONE: Zone = 1;
/** Setting target: between zones 2 and 3, close to the net. */
export const TARGET: Pt = { x: 6, y: 1 };
export const SETTER_MAX = 3;
/** Players standing at least this far from the net count as receivers. */
export const RECEIVE_LINE = 3.5;
export const RECEPTION_MIN = 0.85;

/** Back-row middle blocker — replaced by the libero in serve-receive. */
export function liberoFor(setterZone: Zone): BaseRole {
  const z = rotationZones(setterZone);
  return isFrontZone(z.MB1) ? "MB2" : "MB1";
}

/** Role → zone for the six players actually on court during serve-receive (libero in for the back-row MB). */
export function courtZones(setterZone: Zone = PUZZLE_SETTER_ZONE): Partial<Record<Role, Zone>> {
  const z = rotationZones(setterZone);
  const lib = liberoFor(setterZone);
  const out: Partial<Record<Role, Zone>> = {};
  (Object.keys(z) as BaseRole[]).forEach((r) => {
    out[r === lib ? "L" : r] = z[r];
  });
  return out;
}
export const PUZZLE_ROLES = Object.keys(courtZones()) as Role[];

/**
 * The assistant coach's whiteboard draft: a "textbook" 3-passer W that puts our weakest passer in the
 * middle of the reception and has two overlap faults (S in front of OH1, S left of L).
 */
export const DRAFT: Record<string, Pt> = {
  OPP: { x: 1.5, y: 1.2 },
  MB1: { x: 4.5, y: 1.2 },
  OH1: { x: 5.0, y: 5.6 },
  OH2: { x: 1.6, y: 6.2 },
  L: { x: 7.6, y: 6.2 },
  S: { x: 7.0, y: 4.2 },
};

export interface HeatCell {
  x: number;
  y: number;
  w: number;
  h: number;
  q: number;
  who: Role | null;
}
const HX = [0.75, 2.25, 3.75, 5.25, 6.75, 8.25];
const HY = [4.75, 6.25, 7.75];
export const reach = (d: number) => (d <= 2.1 ? 1 : Math.max(0.2, 1 - (d - 2.1) / 3));
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
const isPt = (p: unknown): p is Pt => !!p && typeof p === "object" && Number.isFinite((p as Pt).x) && Number.isFinite((p as Pt).y);

/** Expected pass quality for a grid of serve targets: the nearest receiver takes the ball. */
export function receptionMap(pos: Partial<Record<Role, Pt>>): { cells: HeatCell[]; score: number; owners: Partial<Record<Role, number>> } {
  const receivers = PUZZLE_ROLES.filter((r) => isPt(pos[r]) && pos[r]!.y >= RECEIVE_LINE);
  const cells: HeatCell[] = [];
  const owners: Partial<Record<Role, number>> = {};
  for (const y of HY)
    for (const x of HX) {
      let who: Role | null = null;
      let best = Infinity;
      for (const r of receivers) {
        const d = dist(pos[r]!, { x, y });
        if (d < best) {
          best = d;
          who = r;
        }
      }
      const q = who ? TRAITS[who].pass * reach(best) : 0;
      if (who) owners[who] = (owners[who] ?? 0) + 1;
      cells.push({ x: x - 0.75, y: y - 0.75, w: 1.5, h: 1.5, q, who });
    }
  const score = cells.reduce((s, c) => s + c.q, 0) / cells.length;
  return { cells, score, owners };
}

export interface Goal {
  id: string;
  label: string;
  ok: boolean;
}

export function checkFormation(pos: Partial<Record<Role, Pt>>): { faults: Fault[]; goals: Goal[]; ok: boolean; score: number } {
  const zones = courtZones();
  const all = PUZZLE_ROLES.every((r) => isPt(pos?.[r]));
  if (!all) return { faults: [], goals: [{ id: "complete", label: "All six players on court", ok: false }], ok: false, score: 0 };
  const faults = checkOverlap(zones, pos);
  const { score } = receptionMap(pos);
  const sd = dist(pos.S!, TARGET);
  const goals: Goal[] = [
    { id: "legal", label: "Legal at the serve contact (no overlap)", ok: faults.length === 0 },
    { id: "reception", label: `Reception rating ≥ ${Math.round(RECEPTION_MIN * 100)}% (now ${Math.round(score * 100)}%)`, ok: score >= RECEPTION_MIN },
    { id: "setter", label: `Setter ≤ ${SETTER_MAX} m from ◎ (now ${sd.toFixed(1)} m)`, ok: sd <= SETTER_MAX },
  ];
  return { faults, goals, ok: goals.every((g) => g.ok), score };
}

/**
 * The formation matters in the rally: the AI scouts us too and serves at our WEAKEST reception square.
 * Its quality sets how big the green (A-pass) window of the pass meter is (see rally.ts `passWindow`).
 */
export function weakestSpot(pos: Partial<Record<Role, Pt>>): { q: number; who: Role | null; x: number; y: number } {
  const { cells } = receptionMap(pos);
  let worst = cells[0];
  for (const c of cells) if (c.q < worst.q) worst = c;
  return { q: worst.q, who: worst.who, x: worst.x + worst.w / 2, y: worst.y + worst.h / 2 };
}
