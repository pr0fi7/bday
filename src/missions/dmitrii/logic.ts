/**
 * Pure exam rules: Prüfungsformel, route checks, Marschtabelle, breaks, the live storm decision.
 * Shared by the UI (feedback / animation) and validate.ts (authoritative re-check).
 * Problems are returned as language-neutral codes; i18n.ts turns them into DE/EN text.
 */
import {
  ASCENT_MPH,
  DEADLINE,
  DEPARTURE,
  EVENT_POINT,
  GROUP,
  HUT_STATUS,
  PAUSE_OPTIONS,
  SNACK_STRIKE_MIN,
  SPEED_KMH,
  STORM,
  WAYPOINTS,
  isWaypointId,
  segmentBetween,
  type Segment,
  type WaypointId,
} from "./data";

/* ------------------------------------------------------------------ parsing */

/** "14:05", "14.05", "1405", "14h05" → minutes since midnight; null if invalid. */
export function parseTime(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/\s/g, "");
  let m = s.match(/^(\d{1,2})[:.h](\d{2})$/);
  if (!m) m = s.match(/^(\d{2})(\d{2})$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh > 23 || mm > 59) return null;
  return hh * 60 + mm;
}

export function fmtTime(min: number): string {
  const r = Math.round(min);
  return `${String(Math.floor(r / 60) % 24).padStart(2, "0")}:${String(r % 60).padStart(2, "0")}`;
}

/** accepts numbers or strings with "," or "." decimals; null if invalid */
export function parseNum(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim().replace(",", ".").replace(/\s*(km|m|min)$/i, "");
  if (!/^[-+]?\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

/* ------------------------------------------------------------------ model */

export const DEP_MIN = parseTime(DEPARTURE)!;
export const DEADLINE_MIN = parseTime(DEADLINE)!;
export const FORECAST_MIN = parseTime(STORM.forecast)!;
export const UPDATE_MIN = parseTime(STORM.update)!;

export function legAscent(from: WaypointId, to: WaypointId) {
  return Math.max(0, WAYPOINTS[to].h - WAYPOINTS[from].h);
}

/** Prüfungsformel: minutes = km ÷ 3 × 60 + ascent ÷ 300 × 60 */
export function legMinutes(km: number, ascentM: number) {
  return (km / SPEED_KMH) * 60 + (ascentM / ASCENT_MPH) * 60;
}

export function minutesBetween(from: WaypointId, to: WaypointId): number | null {
  const s = segmentBetween(from, to);
  return s ? legMinutes(s.km, legAscent(from, to)) : null;
}

/** DIN 33466 / Alpenverein (fun extra): 4 km/h, 300 m/h up, 500 m/h down; larger + half the smaller. */
export function dinMinutes(route: WaypointId[]): number | null {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const s = segmentBetween(route[i - 1], route[i]);
    if (!s) return null;
    const dh = WAYPOINTS[route[i]].h - WAYPOINTS[route[i - 1]].h;
    const horiz = (s.km / 4) * 60;
    const vert = dh > 0 ? (dh / 300) * 60 : (-dh / 500) * 60;
    total += Math.max(horiz, vert) + Math.min(horiz, vert) / 2;
  }
  return total;
}

export interface LegTruth {
  from: WaypointId;
  to: WaypointId;
  seg: Segment;
  km: number;
  ascent: number;
  minutes: number;
}

export function routeLegs(route: WaypointId[]): LegTruth[] | null {
  const legs: LegTruth[] = [];
  for (let i = 1; i < route.length; i++) {
    const from = route[i - 1];
    const to = route[i];
    const seg = segmentBetween(from, to);
    if (!seg) return null;
    const ascent = legAscent(from, to);
    legs.push({ from, to, seg, km: seg.km, ascent, minutes: legMinutes(seg.km, ascent) });
  }
  return legs;
}

export type Pauses = Partial<Record<WaypointId, number>>;

export interface Stop {
  id: WaypointId;
  arrive: number;
  depart: number;
  pause: number;
}

/** Timetable of a route starting at `start` (minutes), with breaks at waypoints. */
export function schedule(route: WaypointId[], pauses: Pauses = {}, start = DEP_MIN): Stop[] | null {
  const legs = routeLegs(route);
  if (!legs) return null;
  const stops: Stop[] = [];
  let t = start;
  for (let i = 0; i < route.length; i++) {
    if (i > 0) t += legs[i - 1].minutes;
    const pause = i < route.length - 1 ? pauses[route[i]] ?? 0 : 0;
    stops.push({ id: route[i], arrive: t, depart: t + pause, pause });
    t += pause;
  }
  return stops;
}

/** Waypoints above the storm line = exposed (Joch, Sattel …). */
export const isExposed = (p: WaypointId) => WAYPOINTS[p].h > STORM.altitude;

/* ------------------------------------------------------------------ problems */

export interface Problem {
  code:
    | "noEvidence"
    | "unknownPoint"
    | "tooShort"
    | "start"
    | "goal"
    | "twice"
    | "noTrail"
    | "closed"
    | "technical"
    | "late"
    | "legCount"
    | "legKm"
    | "legMin"
    | "pause"
    | "jochForecast"
    | "decision"
    | "turnMissing"
    | "turnWrong"
    | "lightning"
    | "back"
    | "lateEvent";
  p?: Record<string, string | number>;
}

export type Res<T = object> = ({ ok: true } & T) | { ok: false; problem: Problem };

/* ------------------------------------------------------------------ route */

export function checkRoute(raw: unknown): Res<{ route: WaypointId[] }> {
  if (!Array.isArray(raw) || !raw.every(isWaypointId)) return { ok: false, problem: { code: "unknownPoint" } };
  const route = raw as WaypointId[];
  if (route.length < 2) return { ok: false, problem: { code: "tooShort" } };
  if (route[0] !== "A") return { ok: false, problem: { code: "start" } };
  if (route[route.length - 1] !== "F") return { ok: false, problem: { code: "goal" } };
  if (new Set(route).size !== route.length) return { ok: false, problem: { code: "twice" } };
  const legs = routeLegs(route);
  if (!legs) return { ok: false, problem: { code: "noTrail" } };
  for (const l of legs) {
    if (l.seg.status === "closed") return { ok: false, problem: { code: "closed", p: { leg: `${l.from}–${l.to}` } } };
    if (l.seg.status === "technical" && GROUP.beginners > 0)
      return { ok: false, problem: { code: "technical", p: { leg: `${l.from}–${l.to}`, n: GROUP.beginners } } };
  }
  return { ok: true, route };
}

/* ------------------------------------------------------------------ Marschtabelle */

export interface LegInput {
  km: string;
  minutes: string;
}

export const TOL = { km: 0.05, minutes: 2, time: 2 };
/**
 * Turnaround window: storm − buffer − walk B→D is the latest sound answer (±2 min rounding).
 * Extra safety margin (slow beginners, getting fully below 1600 m on the far side) is sound
 * reasoning too, so up to 15 min earlier is accepted.
 */
export const TURN_EXTRA_MARGIN = 15;

export interface CardCells {
  km: boolean;
  minutes: boolean;
}

export function checkCard(route: WaypointId[], inputs: unknown): Res & { cells: CardCells[] } {
  const legs = routeLegs(route);
  if (!legs || !Array.isArray(inputs) || inputs.length !== legs.length)
    return { ok: false, cells: [], problem: { code: "legCount" } };
  const cells = legs.map((l, i) => {
    const inp = (inputs[i] ?? {}) as Partial<LegInput>;
    const km = parseNum(inp.km);
    const min = parseNum(inp.minutes);
    return {
      km: km !== null && Math.abs(km - l.km) <= TOL.km + 1e-9,
      minutes: min !== null && Math.abs(min - l.minutes) <= TOL.minutes,
    };
  });
  const bad = cells.findIndex((c) => !c.km || !c.minutes);
  if (bad >= 0)
    return { ok: false, cells, problem: { code: cells[bad].km ? "legMin" : "legKm", p: { leg: `${legs[bad].from}→${legs[bad].to}` } } };
  return { ok: true, cells };
}

/* ------------------------------------------------------------------ breaks */

/** Only intermediate waypoints, only allowed durations. */
export function checkPauses(route: WaypointId[], raw: unknown, allowed: WaypointId[] = route.slice(1, -1)): Res<{ pauses: Pauses }> {
  const pauses: Pauses = {};
  if (raw == null) return { ok: true, pauses };
  if (typeof raw !== "object" || Array.isArray(raw)) return { ok: false, problem: { code: "pause" } };
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!isWaypointId(k) || !allowed.includes(k) || typeof v !== "number" || !(PAUSE_OPTIONS as readonly number[]).includes(v))
      return { ok: false, problem: { code: "pause" } };
    if (v) pauses[k] = v;
  }
  return { ok: true, pauses };
}

export const totalPause = (p: Pauses) => Object.values(p).reduce<number>((a, b) => a + (b ?? 0), 0);

/* ------------------------------------------------------------------ plan (before departure) */

export interface PlanEvidence {
  route: WaypointId[];
  legs: LegInput[];
  pauses: Pauses;
}

/** Latest departure from an exposed point under a storm starting at `storm`. */
export const exposedDeadline = (storm: number) => storm - STORM.buffer;

export function checkPlan(raw: unknown): Res<{ route: WaypointId[]; pauses: Pauses; stops: Stop[]; cells: CardCells[] }> {
  if (!raw || typeof raw !== "object") return { ok: false, problem: { code: "noEvidence" } };
  const e = raw as Partial<Record<keyof PlanEvidence, unknown>>;
  const r = checkRoute(e.route);
  if (!r.ok) return r;
  const card = checkCard(r.route, e.legs);
  if (!card.ok) return card;
  const pz = checkPauses(r.route, e.pauses);
  if (!pz.ok) return pz;
  const stops = schedule(r.route, pz.pauses)!;
  for (const s of stops)
    if (isExposed(s.id) && s.depart > exposedDeadline(FORECAST_MIN))
      return { ok: false, problem: { code: "jochForecast", p: { p: s.id, t: fmtTime(s.depart), storm: STORM.forecast } } };
  const arrival = stops[stops.length - 1].arrive;
  if (arrival > DEADLINE_MIN) return { ok: false, problem: { code: "late", p: { t: fmtTime(arrival) } } };
  return { ok: true, route: r.route, pauses: pz.pauses, stops, cells: card.cells };
}

/* ------------------------------------------------------------------ live storm event */

export interface EventSituation {
  at: WaypointId;
  /** clock when the radio message arrives (arrival at the junction) */
  time: number;
  /** beginners took an unplanned chocolate break (no break planned at all) */
  strike: boolean;
  storm: number;
  /** latest departure from the junction towards the Joch (derived from the storm ETA) */
  turnLatest: number;
}

/** The exposed neighbour of the junction (the Joch). */
export const JOCH: WaypointId = "D";

export function situation(route: WaypointId[], pauses: Pauses): EventSituation | null {
  const stops = schedule(route, pauses);
  const at = stops?.find((s) => s.id === EVENT_POINT);
  if (!at) return null;
  const toJoch = minutesBetween(EVENT_POINT, JOCH)!;
  return {
    at: EVENT_POINT,
    time: at.arrive,
    strike: totalPause(pauses) === 0,
    storm: UPDATE_MIN,
    turnLatest: exposedDeadline(UPDATE_MIN) - toJoch,
  };
}

export interface Decision {
  /** "spätestens ab B Richtung Joch um …" */
  turnaround: string;
  /** next waypoint from the junction */
  next: WaypointId | "";
  /** breaks from here on (junction and later) */
  pauses: Pauses;
}

/** Earliest departure from the junction: arrival + planned break at B (or the chocolate strike). */
export function departFromJunction(sit: EventSituation, decisionPauses: Pauses = {}): number {
  const b = decisionPauses.B ?? 0;
  return sit.time + (sit.strike ? Math.max(b, SNACK_STRIKE_MIN) : b);
}

export type OutcomeKind = "ok" | "lightning" | "closed" | "back" | "late" | "turn" | "invalid";

export interface Outcome {
  ok: boolean;
  kind: OutcomeKind;
  problem?: Problem;
  /** path walked from the junction (for the animation) */
  path: WaypointId[];
  stops: Stop[];
  /** clock time the story ends (arrival / lightning) */
  end: number;
}

/** Where the remaining tour goes after choosing `next` at the junction. */
export function continuation(next: WaypointId): WaypointId[] | null {
  if (next === "H") return ["B", "H", "F"];
  if (next === "D") return ["B", "D", "F"];
  if (next === "A") return ["B", "A"];
  if (next === "C") return ["B", "C"];
  return null;
}

/**
 * Classifies a turnaround answer. "ok" = within [latest − margin, latest + tolerance].
 * Typical slips get their own feedback: forgot the walking time / forgot the buffer.
 */
export function judgeTurnaround(tu: number, sit: EventSituation): "ok" | "late" | "early" | "walk" | "buffer" {
  if (tu >= sit.turnLatest - TURN_EXTRA_MARGIN && tu <= sit.turnLatest + TOL.time) return "ok";
  if (tu < sit.turnLatest) return "early";
  const toJoch = minutesBetween(EVENT_POINT, JOCH)!;
  if (Math.abs(tu - exposedDeadline(sit.storm)) <= TOL.time) return "walk";
  if (Math.abs(tu - (sit.storm - toJoch)) <= TOL.time) return "buffer";
  return "late";
}

export function decide(route: WaypointId[], pauses: Pauses, raw: unknown): Outcome {
  const sit = situation(route, pauses);
  const bad = (kind: OutcomeKind, problem: Problem, path: WaypointId[] = [EVENT_POINT], stops: Stop[] = [], end = sit?.time ?? 0): Outcome => ({
    ok: false,
    kind,
    problem,
    path,
    stops,
    end,
  });
  if (!sit) return bad("invalid", { code: "decision" });
  const d = (raw ?? {}) as Partial<Decision>;
  const next = d.next;
  const path = isWaypointId(next) ? continuation(next) : null;
  if (!path) return bad("invalid", { code: "decision" });
  const pz = checkPauses(path, d.pauses, path.slice(0, -1));
  if (!pz.ok) return bad("invalid", pz.problem);
  const p: Pauses = { ...pz.pauses };
  if (sit.strike) p.B = Math.max(p.B ?? 0, SNACK_STRIKE_MIN);
  const stops = schedule(path, p, sit.time)!;
  const end = stops[stops.length - 1].arrive;

  if (segmentBetween("B", path[1])?.status === "closed") return bad("closed", { code: "closed", p: { leg: `B–${path[1]}` } }, path, stops, sit.time);
  if (path[path.length - 1] !== "F") return bad("back", { code: "back" }, path, stops, end);
  const tu = parseTime(d.turnaround);
  const exposed = stops.find((s) => isExposed(s.id));
  if (exposed && exposed.depart > exposedDeadline(sit.storm)) {
    // Explain the failure with the player's OWN turnaround: either it had already passed when they
    // left B (their maths was right, the choice was not), or their turnaround was miscalculated.
    const dep = stops[0].depart;
    const why = tu === null ? "none" : judgeTurnaround(tu, sit) !== "ok" ? "wrong" : "passed";
    return bad(
      "lightning",
      {
        code: "lightning",
        p: { t: fmtTime(exposed.arrive), storm: fmtTime(sit.storm), hut: HUT_STATUS[exposed.id] ?? "open", dep: fmtTime(dep), turn: tu === null ? "" : fmtTime(tu), why },
      },
      path,
      stops,
      exposed.arrive,
    );
  }
  if (tu === null) return bad("turn", { code: "turnMissing" }, path, stops, end);
  const turn = judgeTurnaround(tu, sit);
  if (turn !== "ok") return bad("turn", { code: "turnWrong", p: { dir: turn } }, path, stops, end);
  if (end > DEADLINE_MIN) return bad("late", { code: "lateEvent", p: { t: fmtTime(end) } }, path, stops, end);
  return { ok: true, kind: "ok", path, stops, end };
}

/* ------------------------------------------------------------------ full evidence */

export interface Evidence extends PlanEvidence {
  decision: Decision;
}

export function checkAll(raw: unknown): Res {
  const plan = checkPlan(raw);
  if (!plan.ok) return plan;
  const out = decide(plan.route, plan.pauses, (raw as Evidence).decision);
  if (!out.ok) return { ok: false, problem: out.problem ?? { code: "decision" } };
  return { ok: true };
}
