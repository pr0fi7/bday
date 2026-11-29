/**
 * Stage 2 — kitchen alchemy: the legendary Rotana apple pie. Pure rules.
 * Layer the dish from the alchemy scroll's riddles, set the oven, bake. Wrong pies fail spectacularly.
 */

export type IngredientId =
  | "pastry"
  | "apples"
  | "onion"
  | "cinnamon"
  | "sugar"
  | "salt"
  | "wasabi"
  | "lattice";

export interface Ingredient {
  id: IngredientId;
  emoji: string;
  name: string;
}

/** Shelf order is shuffled on purpose (not the recipe order). */
export const SHELF: Ingredient[] = [
  { id: "salt", emoji: "🧂", name: "Red Sea salt" },
  { id: "apples", emoji: "🍎", name: "Apples" },
  { id: "lattice", emoji: "🧇", name: "Pastry lattice" },
  { id: "wasabi", emoji: "🟢", name: "Wasabi" },
  { id: "sugar", emoji: "🍚", name: "Sugar" },
  { id: "onion", emoji: "🧅", name: "Onion" },
  { id: "pastry", emoji: "🥟", name: "Butter pastry" },
  { id: "cinnamon", emoji: "🪵", name: "Cinnamon" },
];

export const SCROLL: { n: string; slot: string; text: string }[] = [
  { n: "I", slot: "foundation", text: "First, the foundation: it crumbles, yet holds everything up." },
  { n: "II", slot: "heart", text: "The heart: the round fruit behind a thousand fairy-tale curses." },
  { n: "III", slot: "spirit", text: "The spirit: tree bark that smells of winter markets." },
  { n: "IV", slot: "sweetness", text: "The sweetness: white sand — but never from the sea." },
  { n: "V", slot: "crown", text: "Last, the crown: a woven gate of pastry." },
];
/** The dish holds exactly one layer per riddle. */
export const DISH_SIZE = SCROLL.length;
/** Oven starts close to — but not at — a good setting, so the oven riddle still matters. */
export const OVEN_START = { temp: 160, minutes: 30 };
export const OVEN_RIDDLE = "Fire: a half-turn of the dial, like a perfect pivot on court (°C). Time: three quarters of an hour.";

export const TEMP_MIN = 100;
export const TEMP_MAX = 300;
export const MIN_MIN = 5;
export const MIN_MAX = 120;

export interface PieAttempt {
  layers: IngredientId[];
  temp: number;
  minutes: number;
}

export type PieVerdict = { ok: true; text: string } | { ok: false; code: string; text: string; tip: string };

const MIDDLE: IngredientId[] = ["apples", "cinnamon", "sugar"];

/** A gentle, concrete nudge for each failure (shown under the funny verdict). */
const TIPS: Record<string, string> = {
  salt: "Riddle IV is sand that is NOT from the sea — the white stuff from a sugar bowl.",
  onion: "No onion in any riddle — swap it for something from the scroll.",
  wasabi: "Wasabi is in no riddle (sushi night is another day) — take it out.",
  base: "Layer 1 (riddle I, the foundation) is the crumbly base: Butter pastry.",
  crown: "The last layer (riddle V, the crown) must be the Pastry lattice — and only there.",
  "missing-apples": "Riddle II, the heart: the fairy-tale fruit (think: a poisoned one) — Apples.",
  "missing-cinnamon": "Riddle III, the spirit: bark that smells of winter markets — Cinnamon.",
  "missing-sugar": "Riddle IV, the sweetness: white sand that is not from the sea — Sugar.",
  extra: "Exactly five layers, each ingredient once.",
  oven: "Set both oven dials.",
  hot: "Too hot. A half-turn of a dial is 180 — try 170–200 °C.",
  cold: "Too cold. A half-turn of a dial is 180 — try 170–200 °C.",
  short: "Not long enough. Three quarters of an hour = 45 min (35–55 is fine).",
  long: "Too long. Three quarters of an hour = 45 min (35–55 is fine).",
};

export function bake(a: PieAttempt): PieVerdict {
  const v = bakeRaw(a);
  return v.ok ? v : { ...v, tip: TIPS[v.code] ?? "" };
}

function bakeRaw(a: PieAttempt): { ok: true; text: string } | { ok: false; code: string; text: string } {
  const L = Array.isArray(a.layers) ? a.layers : [];
  if (L.includes("salt")) return { ok: false, code: "salt", text: "🧂 The pie tastes exactly like the Red Sea. The dragon spits it into the pool. A lifeguard blows a whistle." };
  if (L.includes("onion")) return { ok: false, code: "onion", text: "🧅 Everyone in the lobby is crying. Even the dragon. Wrong kind of tears." };
  if (L.includes("wasabi")) return { ok: false, code: "wasabi", text: "🟢 Green fire shoots out of the dragon's nose. It is impressed. It is not calmer. Sushi belongs elsewhere." };
  if (L[0] !== "pastry") return { ok: false, code: "base", text: "🫠 No foundation: the filling oozes through the oven grill. The kitchen needs an exorcist." };
  if (L[L.length - 1] !== "lattice" || L.indexOf("lattice") !== L.length - 1)
    return { ok: false, code: "crown", text: "👑 The crown is buried inside. It looks like a cursed lasagna." };
  const mid = L.slice(1, -1);
  for (const m of MIDDLE)
    if (!mid.includes(m)) {
      const t: Record<string, string> = {
        apples: "🥧 An apple pie… without apples. The dragon files a complaint with reception.",
        cinnamon: "😐 Edible, but it has no spirit. The dragon yawns a small smoke ring.",
        sugar: "🍋 Sour enough to make a dragon squint. Something sweet is missing.",
      };
      return { ok: false, code: `missing-${m}`, text: t[m] };
    }
  if (mid.length !== MIDDLE.length || L.filter((x) => x === "pastry").length !== 1)
    return { ok: false, code: "extra", text: "🏗️ The pie is now three storeys tall and has its own postcode. Each layer once, please." };
  const temp = Number(a.temp);
  const min = Number(a.minutes);
  if (!Number.isFinite(temp) || !Number.isFinite(min)) return { ok: false, code: "oven", text: "The oven does not understand that setting." };
  if (temp > 200) return { ok: false, code: "hot", text: "🔥 Charcoal. The dragon thinks it's an egg and starts nesting on it." };
  if (temp < 170) return { ok: false, code: "cold", text: "🥗 Warm apple salad in a pastry hat. Not legendary." };
  if (min < 35) return { ok: false, code: "short", text: "🫓 Raw dough. The pie wobbles like a nervous tourist." };
  if (min > 55) return { ok: false, code: "long", text: "🗿 A pie fossil. The Egyptian Museum wants it for the pharaoh wing." };
  return { ok: true, text: "🥧✨ LEGENDARY APPLE PIE. Golden lattice, cinnamon steam. The whole resort turns its head." };
}
