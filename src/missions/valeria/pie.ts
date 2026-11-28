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

export const SCROLL: { n: string; text: string }[] = [
  { n: "I", text: "First, the foundation: it crumbles, yet holds everything up." },
  { n: "II", text: "The heart: the round fruit behind a thousand fairy-tale curses." },
  { n: "III", text: "The spirit: tree bark that smells of winter markets." },
  { n: "IV", text: "The sweetness: white sand — but never from the sea." },
  { n: "V", text: "Last, the crown: a woven gate of pastry." },
];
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

export type PieVerdict = { ok: true; text: string } | { ok: false; code: string; text: string };

const MIDDLE: IngredientId[] = ["apples", "cinnamon", "sugar"];

export function bake(a: PieAttempt): PieVerdict {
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
