/** Tiny map maths: bounds derived from content, equirectangular projection, pin checking. Pure. */

export interface Bounds {
  lonMin: number;
  lonMax: number;
  latMin: number;
  latMax: number;
}
export interface LatLon {
  lat: number;
  lon: number;
}

/** Generous pin tolerance in "degrees on the ground" (~1° ≈ 111 km): a tap counts for the memory nearest to it within this radius. */
export const PIN_TOLERANCE_DEG = 5;
/** SVG units per degree of latitude. */
export const SCALE = 10;

/** Fixed frame: Galicia (west) to eastern Ukraine (east). Grows if a memory ever falls outside it. */
const DEFAULT: Bounds = { lonMin: -10.5, lonMax: 40, latMin: 38.5, latMax: 54 };

export function mapBounds(memories: { lat: number; lon: number }[]): Bounds {
  const b = { ...DEFAULT };
  for (const m of memories) {
    b.lonMin = Math.min(b.lonMin, Math.floor(m.lon - 2));
    b.lonMax = Math.max(b.lonMax, Math.ceil(m.lon + 2));
    b.latMin = Math.min(b.latMin, Math.floor(m.lat - 2));
    b.latMax = Math.max(b.latMax, Math.ceil(m.lat + 2));
  }
  b.latMin = Math.max(-85, b.latMin);
  b.latMax = Math.min(85, b.latMax);
  return b;
}

/** Country names drawn on the map so the places are findable without borders. */
export const COUNTRY_LABELS: { name: string; lat: number; lon: number }[] = [
  { name: "SPAIN", lat: 40.2, lon: -4.2 },
  { name: "FRANCE", lat: 45.3, lon: 2.6 },
  { name: "BELGIUM", lat: 52.9, lon: 3.4 },
  { name: "GERMANY", lat: 49.3, lon: 11.5 },
  { name: "POLAND", lat: 52.9, lon: 21.5 },
  { name: "ITALY", lat: 43.2, lon: 12.0 },
  { name: "UKRAINE", lat: 50.2, lon: 30.5 },
  { name: "Black Sea", lat: 43.3, lon: 34.0 },
  { name: "Atlantic", lat: 46.0, lon: -7.8 },
];

export function lonFactor(b: Bounds) {
  return Math.cos((((b.latMin + b.latMax) / 2) * Math.PI) / 180);
}

export function viewSize(b: Bounds) {
  return { w: (b.lonMax - b.lonMin) * lonFactor(b) * SCALE, h: (b.latMax - b.latMin) * SCALE };
}

export function project(b: Bounds, p: LatLon) {
  return { x: (p.lon - b.lonMin) * lonFactor(b) * SCALE, y: (b.latMax - p.lat) * SCALE };
}

export function unproject(b: Bounds, x: number, y: number): LatLon {
  return { lon: x / (lonFactor(b) * SCALE) + b.lonMin, lat: b.latMax - y / SCALE };
}

/** Approximate ground distance in degrees (longitude shrunk by cos(lat)). */
export function degDistance(a: LatLon, b: LatLon) {
  const k = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const dlat = a.lat - b.lat;
  const dlon = (a.lon - b.lon) * k;
  return Math.sqrt(dlat * dlat + dlon * dlon);
}

function asLatLon(pin: unknown): LatLon | null {
  if (!pin || typeof pin !== "object") return null;
  const p = pin as Partial<LatLon>;
  if (typeof p.lat !== "number" || typeof p.lon !== "number" || !Number.isFinite(p.lat) || !Number.isFinite(p.lon)) return null;
  return { lat: p.lat, lon: p.lon };
}

/** The memory a tap points at: the nearest marker, if within the tolerance. */
export function nearestMemory<T extends LatLon & { id: string }>(all: T[], pin: unknown): T | null {
  const p = asLatLon(pin);
  if (!p) return null;
  let best: T | null = null;
  let bestD = Infinity;
  for (const m of all) {
    const d = degDistance(p, m);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return best && bestD <= PIN_TOLERANCE_DEG ? best : null;
}

/** A pin is correct if the nearest memory marker to it is this memory (and it is within the tolerance). */
export function isPinCorrect<T extends LatLon & { id: string }>(m: T, pin: unknown, all: T[] = [m]): boolean {
  return nearestMemory(all, pin)?.id === m.id;
}

export function formatCoords(p: LatLon) {
  const ns = p.lat >= 0 ? "N" : "S";
  const ew = p.lon >= 0 ? "E" : "W";
  return `${Math.abs(p.lat).toFixed(2)}°${ns} ${Math.abs(p.lon).toFixed(2)}°${ew}`;
}

/** Very rough, stylised coastlines [lon, lat]. Decorative only — never used for checking. */
export const LAND: [number, number][][] = [
  // continental Europe (Iberia → Med → Black Sea → east edge → Scandinavia → North Sea → Biscay)
  [
    [-9.5, 38.8], [-8.9, 37.0], [-7.4, 37.2], [-6.3, 36.8], [-5.6, 36.0], [-4.4, 36.7], [-2.1, 36.7], [-0.6, 37.6],
    [0.2, 38.8], [-0.3, 39.5], [0.9, 40.8], [3.2, 41.9], [3.1, 43.1], [4.6, 43.4], [6.0, 43.1], [7.5, 43.8],
    [8.8, 44.4], [10.2, 43.9], [11.0, 42.5], [12.5, 41.6], [14.0, 40.8], [15.6, 40.1], [16.0, 38.9], [15.7, 38.0],
    [16.1, 38.0], [17.1, 39.0], [17.2, 40.4], [18.5, 40.1], [18.0, 40.7], [16.0, 41.9], [14.2, 42.5], [12.4, 44.2],
    [12.3, 45.4], [13.6, 45.7], [14.5, 45.2], [15.2, 44.2], [16.4, 43.5], [17.6, 42.9], [18.5, 42.4], [19.4, 41.8],
    [19.4, 40.4], [20.0, 39.6], [21.0, 38.3], [21.6, 37.0], [22.8, 36.5], [23.2, 37.8], [24.0, 38.2], [22.6, 38.9],
    [23.4, 39.9], [24.0, 40.7], [26.0, 40.8], [27.5, 41.0], [28.9, 41.2], [28.0, 42.0], [27.7, 42.6], [28.6, 43.7],
    [29.6, 45.2], [30.8, 46.5], [31.7, 46.6], [33.5, 46.0], [35.0, 45.4], [36.0, 45.6], [35.0, 46.3], [37.6, 47.1],
    [40, 47.3], [60, 47.3], [60, 75], [25, 71.5], [18, 70], [14, 68], [12.5, 66], [10.5, 64], [8.5, 63.3], [5.2, 62],
    [5.0, 60], [5.6, 58.9], [7.0, 58.0], [8.3, 58.1], [9.6, 59.0], [10.6, 57.7], [8.1, 56.5], [8.6, 55.0],
    [8.6, 53.9], [7.0, 53.5], [4.8, 53.0], [4.0, 51.9], [3.2, 51.3], [1.6, 50.9], [1.6, 50.2], [0.2, 49.7],
    [-1.3, 49.7], [-1.9, 48.7], [-3.0, 48.8], [-4.7, 48.4], [-4.3, 47.8], [-2.2, 47.2], [-1.2, 46.2], [-1.2, 44.6],
    [-1.6, 43.4], [-3.8, 43.4], [-5.9, 43.6], [-8.0, 43.7], [-9.3, 43.0], [-8.9, 42.0], [-8.7, 40.6],
  ],
  // Great Britain
  [
    [-5.7, 50.1], [-3.4, 50.6], [-1.0, 50.8], [1.4, 51.2], [1.7, 52.6], [0.3, 53.4], [-0.2, 54.5], [-1.6, 55.6],
    [-2.1, 57.1], [-1.8, 57.6], [-4.0, 57.7], [-3.0, 58.6], [-5.0, 58.6], [-5.7, 57.5], [-5.6, 56.3], [-6.2, 56.0],
    [-4.9, 55.0], [-3.1, 54.9], [-3.6, 54.2], [-2.9, 53.8], [-3.1, 53.3], [-4.6, 53.3], [-4.1, 52.5], [-5.3, 51.8],
    [-3.1, 51.4], [-4.2, 51.2],
  ],
  // Ireland
  [
    [-6.0, 52.2], [-6.1, 53.5], [-5.6, 54.6], [-6.2, 55.3], [-7.4, 55.4], [-8.5, 54.5], [-10.0, 54.2], [-9.9, 53.4],
    [-9.0, 53.2], [-9.9, 52.1], [-10.2, 51.8], [-8.5, 51.6],
  ],
  [[12.4, 38.0], [15.6, 38.3], [15.1, 36.7]], // Sicily
  [[8.4, 41.0], [9.8, 41.0], [9.6, 39.1], [8.4, 39.0]], // Sardinia
  [[8.6, 42.9], [9.5, 42.9], [9.2, 41.4], [8.7, 41.9]], // Corsica
  // North Africa
  [[-20, 35], [-6, 35.8], [-2, 35.1], [3, 36.8], [10, 37.2], [11, 36.8], [10.2, 34], [11, 33], [15, 32.2], [20, 30.5], [32, 31], [40, 31], [40, 10], [-20, 10]],
  // Anatolia
  [[26, 40], [26.2, 39], [27, 37], [28, 36.6], [30.5, 36.3], [36, 36.6], [40, 36.6], [40, 42], [33, 42], [29, 41.2], [26.7, 40.4]],
];

/** Seas punched back out of the land (Baltic + Kattegat). */
export const SEAS: [number, number][][] = [
  [
    [10.6, 57.7], [11.5, 58.8], [11.9, 57.7], [12.7, 56.3], [12.9, 55.4], [14.3, 55.6], [16.0, 56.2], [16.6, 57.0],
    [16.6, 58.4], [18.3, 59.3], [17.4, 60.6], [17.3, 61.7], [19.0, 63.4], [21.0, 64.6], [22.2, 65.8], [25.3, 65.4],
    [24.6, 64.6], [21.5, 63.0], [21.4, 61.0], [22.9, 59.9], [25.0, 60.3], [28.0, 60.5], [30.0, 60.0], [28.0, 59.5],
    [24.0, 59.4], [23.4, 58.9], [24.3, 58.2], [23.6, 57.6], [24.4, 57.1], [21.4, 57.3], [21.0, 56.0], [21.2, 55.2],
    [20.0, 54.9], [19.5, 54.4], [18.6, 54.5], [17.5, 54.8], [16.0, 54.3], [14.2, 53.9], [12.0, 54.2], [10.9, 54.0],
    [10.0, 54.6], [10.2, 55.6], [10.0, 56.5],
  ],
  // Black Sea interior is already sea (outside the continental polygon); Adriatic likewise.
];
