/** Static data for "The Missing Film". Pure: no React, no DOM. */

// ───────────────────────── CLIPS ─────────────────────────
export type ClipId = "exit2" | "exit1" | "market" | "temple" | "tea" | "studio";

export interface ClipDef {
  id: ClipId;
  /** n for /media/missions/yaroslav_taiwan/clip-<n>.mp4 */
  n: number;
  /** Fake camera filename shown in the bin — deliberately uninformative. */
  file: string;
  /** Source length in seconds. */
  duration: number;
  /** Accent used for the clip block on the timeline. */
  color: string;
}

export const CLIPS: readonly ClipDef[] = [
  { id: "exit1", n: 1, file: "A001_C017.mov", duration: 5, color: "#4f7cff" },
  { id: "market", n: 2, file: "A001_C021.mov", duration: 8, color: "#ff8a3d" },
  { id: "tea", n: 3, file: "A002_C003.mov", duration: 6, color: "#c58b4a" },
  { id: "exit2", n: 4, file: "A001_C018.mov", duration: 5, color: "#3fbf7f" },
  { id: "studio", n: 5, file: "B004_C001.mov", duration: 6, color: "#b06cff" },
  { id: "temple", n: 6, file: "A003_C009.mov", duration: 5, color: "#ff4d6d" },
];

export const CLIP_BY_ID: Record<ClipId, ClipDef> = Object.fromEntries(CLIPS.map((c) => [c.id, c])) as Record<ClipId, ClipDef>;

export const clipVideoSrc = (n: number) => `/media/missions/yaroslav_taiwan/clip-${n}.mp4`;

// ─────────────────────── TRANSITIONS ───────────────────────
export type TransitionId = "cut" | "dissolve" | "whip" | "wipe" | "star";

export const TRANSITIONS: readonly { id: TransitionId; label: string; zh: string; icon: string }[] = [
  { id: "cut", label: "Cut", zh: "直接切", icon: "│" },
  { id: "dissolve", label: "Cross Dissolve", zh: "淡入", icon: "◐" },
  { id: "whip", label: "Whip Pan", zh: "甩鏡", icon: "⇶" },
  { id: "wipe", label: "Linear Wipe", zh: "擦除", icon: "▤" },
  { id: "star", label: "Star Wipe", zh: "星星特效", icon: "★" },
];

/** Seconds a non-cut transition occupies at the start of the incoming clip. */
export const TRANSITION_LEN = 0.5;

// ─────────────────────── DIRECTOR'S NOTES ───────────────────────
/**
 * A word in the notes. `py` = pinyin (free to reveal), `en` = English gloss
 * (only for the harder words; costs one cup of the director's patience).
 * Plain strings are punctuation / glue and are not tappable.
 */
export interface NoteWord {
  t: string;
  py: string;
  en?: string;
}
export type NoteToken = string | NoteWord;
const w = (t: string, py: string, en?: string): NoteWord => (en ? { t, py, en } : { t, py });

const EXIT2 = w("二號出口", "èr hào chūkǒu");
const PASS = w("經過", "jīngguò", "to pass by");
const MARKET = w("夜市", "yèshì");
const TEMPLE = w("廟", "miào");
const TO = w("到", "dào");
const USE = w("用", "yòng");
const DONT = w("不要", "búyào");
const STUDIO = w("攝影棚", "shèyǐngpéng", "film studio");

export const NOTES_TITLE = "導演筆記 ·《失落的影片》";
export const NOTES_ROUTE: readonly NoteToken[][] = [
  [w("從", "cóng"), EXIT2, w("出去", "chūqù"), "，", w("右轉", "yòu zhuǎn"), "。"],
  [PASS, MARKET, "。"],
  [TO, TEMPLE, "，", w("左轉", "zuǒ zhuǎn"), "。"],
  [DONT, PASS, w("珍珠奶茶店", "zhēnzhū nǎichá diàn"), "！", w("導演", "dǎoyǎn", "the director"), w("會", "huì"), w("停下來", "tíng xiàlái", "to stop"), w("買", "mǎi"), "。"],
  [w("最後", "zuìhòu"), TO, STUDIO, "。"],
];
export const NOTES_EDIT: readonly NoteToken[][] = [
  [w("第一個", "dì yī ge"), w("鏡頭", "jìngtóu", "shot (camera shot)"), "：", EXIT2, "，", w("兩秒", "liǎng miǎo"), "。"],
  [MARKET, "：", USE, w("淡入", "dànrù", "fade in (cross dissolve)"), "。", w("從", "cóng"), w("第三秒", "dì sān miǎo"), w("開始", "kāishǐ"), "，", USE, w("四秒", "sì miǎo"), "。"],
  [TEMPLE, "：", USE, w("甩鏡", "shuǎi jìng", "whip pan (swing the camera fast)"), "，", w("兩秒半", "liǎng miǎo bàn"), "。"],
  [STUDIO, "：", w("直接切", "zhíjiē qiē", "cut straight in (hard cut)"), "，", w("三秒", "sān miǎo"), "。"],
  [DONT, USE, w("星星", "xīngxing"), w("特效", "tèxiào", "special effect"), "！", w("永遠不要", "yǒngyuǎn búyào", "never ever"), "。"],
];
/** Cups of the director's patience = English glosses the player may ask for. */
export const PATIENCE = 4;
/** Every revealed shell hint refills the jar by this many cups (a stuck player is never blocked). */
export const PATIENCE_PER_HINT = 3;

export const noteText = (line: readonly NoteToken[]) => line.map((x) => (typeof x === "string" ? x : x.t)).join("");

// ─────────────────────── TARGET EDIT (validator spec) ───────────────────────
export const TARGET_ORDER: readonly ClipId[] = ["exit2", "market", "temple", "studio"];
export const TARGET_TRANSITIONS: readonly TransitionId[] = ["dissolve", "whip", "cut"];
/** Required durations (seconds) per position; `in` = required in-point if specified. */
export const TARGET_TRIMS: readonly { duration: number; in?: number }[] = [
  { duration: 2 },
  { duration: 4, in: 3 },
  { duration: 2.5 },
  { duration: 3 },
];
export const TRIM_TOLERANCE = 0.3;
export const MIN_CLIP_LEN = 0.5;

// ───────────────────────── MAP ─────────────────────────
export type Landmark = "market" | "temple" | "studio" | "tea" | "seven";

export interface MapNode {
  id: string;
  x: number;
  y: number;
  /** Exit number if this node is a metro exit. */
  exit?: number;
  /** Direction you face when walking out of the exit (screen coords, y down). */
  facing?: { x: number; y: number };
  landmark?: Landmark;
}

const X = [50, 150, 250, 350];
const Y = [40, 130, 220, 310];
const inter = (r: number, c: number): MapNode => ({ id: `a${r}${c}`, x: X[c], y: Y[r] });

const intersections: MapNode[] = [];
for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) intersections.push(inter(r, c));
// The temple sits on the a32 corner.
intersections.find((n) => n.id === "a32")!.landmark = "temple";

/** Nodes that split a street segment [from, to]. */
const splitters: { node: MapNode; between: [string, string] }[] = [
  { node: { id: "E1", x: 200, y: 130, exit: 1, facing: { x: 0, y: -1 } }, between: ["a11", "a12"] },
  { node: { id: "E2", x: 250, y: 175, exit: 2, facing: { x: 1, y: 0 } }, between: ["a12", "a22"] },
  { node: { id: "E3", x: 200, y: 220, exit: 3, facing: { x: 0, y: 1 } }, between: ["a21", "a22"] },
  { node: { id: "E4", x: 150, y: 175, exit: 4, facing: { x: -1, y: 0 } }, between: ["a11", "a21"] },
  { node: { id: "market", x: 250, y: 265, landmark: "market" }, between: ["a22", "a32"] },
  { node: { id: "studio", x: 350, y: 265, landmark: "studio" }, between: ["a23", "a33"] },
  { node: { id: "tea", x: 300, y: 220, landmark: "tea" }, between: ["a22", "a23"] },
  { node: { id: "seven", x: 300, y: 130, landmark: "seven" }, between: ["a12", "a13"] },
];

function buildEdges(): [string, string][] {
  const raw: [string, string][] = [];
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++) {
      if (c < 3) raw.push([`a${r}${c}`, `a${r}${c + 1}`]);
      if (r < 3) raw.push([`a${r}${c}`, `a${r + 1}${c}`]);
    }
  const out: [string, string][] = [];
  for (const [a, b] of raw) {
    const s = splitters.find((sp) => (sp.between[0] === a && sp.between[1] === b) || (sp.between[0] === b && sp.between[1] === a));
    if (s) out.push([a, s.node.id], [s.node.id, b]);
    else out.push([a, b]);
  }
  return out;
}

export const MAP_NODES: readonly MapNode[] = [...intersections, ...splitters.map((s) => s.node)];
export const MAP_EDGES: readonly [string, string][] = buildEdges();
export const NODE_BY_ID: Record<string, MapNode> = Object.fromEntries(MAP_NODES.map((n) => [n.id, n]));

export const LANDMARK_LABEL: Record<Landmark, string> = {
  market: "夜市",
  temple: "星光廟",
  studio: "攝影棚",
  tea: "珍珠奶茶",
  seven: "7-ELEVEN",
};

export const ROUTE_START = "E2";
export const ROUTE_END = "studio";
