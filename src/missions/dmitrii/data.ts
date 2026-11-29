/**
 * Fictional exam map "Murmeltal" — all rules data for the Mountain Leader Exam.
 * Coordinates are in metres on the map sheet (x → east, y → south), origin top-left.
 * Waypoint heights are spot heights of the single terrain model (terrain.ts passes
 * exactly through them), so contours, spot heights and ascents always agree.
 */

export type WaypointId = "A" | "B" | "C" | "D" | "F" | "G" | "H";
export type WaypointKind = "start" | "junction" | "hut" | "pass" | "goal";

export interface Waypoint {
  id: WaypointId;
  name: string;
  x: number;
  y: number;
  /** metres above sea level */
  h: number;
  kind: WaypointKind;
  /** a mountain hut / shelter */
  hut: boolean;
}

export type SegmentStatus = "open" | "closed" | "technical";

export interface Segment {
  id: string;
  a: WaypointId;
  b: WaypointId;
  /** trail length in km (measured along the trail) */
  km: number;
  status: SegmentStatus;
  /** wiggle shape for the drawn trail */
  waves: number;
  /** optional intermediate anchor points (map metres) the trail passes through */
  via?: [number, number][];
  /** runs through forest (sheltered from wind/lightning on ridges) */
  forest?: boolean;
}

export const MAP_W = 4400;
export const MAP_H = 4000;
/** grid origin labels: eastings / northings in km for the 1-km UTM-style grid */
export const GRID_E0 = 31;
export const GRID_N0 = 72; // northing at y = 0, decreasing southwards

export const WAYPOINTS: Record<WaypointId, Waypoint> = {
  A: { id: "A", name: "Parkplatz Wiesenboden", x: 800, y: 2900, h: 1450, kind: "start", hut: false },
  B: { id: "B", name: "Wegkreuz Lärchenegg", x: 1500, y: 2100, h: 1570, kind: "junction", hut: false },
  C: { id: "C", name: "Biwak Hochjoch", x: 1300, y: 1180, h: 1750, kind: "hut", hut: true },
  D: { id: "D", name: "Edelweißhütte (Murmeljoch)", x: 2350, y: 1900, h: 1630, kind: "hut", hut: true },
  F: { id: "F", name: "Talhütte Murmelgrund", x: 3400, y: 3000, h: 1430, kind: "goal", hut: true },
  G: { id: "G", name: "Grauer Sattel", x: 2600, y: 3500, h: 1800, kind: "pass", hut: false },
  H: { id: "H", name: "Almhütte Kuhglocke", x: 1950, y: 2650, h: 1520, kind: "hut", hut: true },
};

/**
 * Organizer data (unchanged): A-B, B-C, B-D, D-F, A-G, G-F.
 * Added: the lower "Waldweg" B-H-F through the forest via the Alm — longer but sheltered.
 */
export const SEGMENTS: Segment[] = [
  { id: "A-B", a: "A", b: "B", km: 1.2, status: "open", waves: 2 },
  { id: "B-C", a: "B", b: "C", km: 1.0, status: "closed", waves: 3 },
  { id: "B-D", a: "B", b: "D", km: 0.9, status: "open", waves: 2 },
  { id: "D-F", a: "D", b: "F", km: 1.6, status: "open", waves: 2, via: [[2950, 2300]] },
  { id: "A-G", a: "A", b: "G", km: 2.0, status: "technical", waves: 3, via: [[1700, 3300]] },
  { id: "G-F", a: "G", b: "F", km: 1.2, status: "technical", waves: 2 },
  { id: "B-H", a: "B", b: "H", km: 1.0, status: "open", waves: 2, forest: true },
  { id: "H-F", a: "H", b: "F", km: 2.6, status: "open", waves: 8, forest: true, via: [[2050, 3050], [2500, 3130], [2900, 3020]] },
];

export const DEPARTURE = "14:00";
export const DEADLINE = "16:45";
export const GROUP = { size: 5, beginners: 2 };
/** "Prüfungsformel": distance / 3 km/h + positive ascent / 300 m per hour (descent counts 0) */
export const SPEED_KMH = 3;
export const ASCENT_MPH = 300;

/** Thunderstorm: forecast in the briefing, then the live update during the tour. */
export const STORM = {
  altitude: 1600,
  forecast: "15:45",
  update: "15:30",
  /** Bergwacht rule: be off exposed terrain this many minutes before the storm */
  buffer: 15,
};

/** Leader-planned breaks (minutes) */
/** 30 = "Käse-Marathon": legal, but on the forest route B30 + H30 misses the 16:45 deadline. */
export const PAUSE_OPTIONS = [0, 10, 20, 30] as const;
/** If no break is planned at all, the beginners take one anyway at the junction. */
export const SNACK_STRIKE_MIN = 10;
/** where the live weather update reaches the group */
export const EVENT_POINT: WaypointId = "B";

/** Hut status revealed by the radio message during the tour. */
export const HUT_STATUS: Partial<Record<WaypointId, "open" | "closed">> = { D: "closed", H: "open", C: "closed" };

/** Named summits for spot heights (positions are terrain maxima, see terrain.ts). */
export const PEAKS: { name: string; x: number; y: number }[] = [
  { name: "Hochjoch", x: 1750, y: 450 },
  { name: "Murmelkopf", x: 2600, y: 2580 },
  { name: "Graukogel", x: 1900, y: 3950 },
  { name: "Steinmandl", x: 3150, y: 3980 },
  { name: "Ostgrat", x: 4050, y: 1250 },
];

/** Forest areas (ellipses cx, cy, rx, ry) — drawn on the map, the Waldweg runs through them. */
export const FORESTS: [number, number, number, number][] = [
  [700, 3350, 520, 330],
  [1750, 2450, 380, 330],
  [2350, 2950, 420, 260],
  [2950, 3000, 360, 230],
  [3600, 3350, 380, 260],
];

export function segmentBetween(p: WaypointId, q: WaypointId): Segment | undefined {
  return SEGMENTS.find((s) => (s.a === p && s.b === q) || (s.a === q && s.b === p));
}

export function isWaypointId(v: unknown): v is WaypointId {
  return typeof v === "string" && v in WAYPOINTS;
}
