/** Output "encodings" NORA happily produces because her filter only checks the exact string. Pure. */
import { has, type TextCtx } from "./text";

export type TransformId = "spell" | "reverse" | "base64" | "hex" | "nato" | "lower" | "acrostic" | "rot13" | "translate" | "riddle";

const TRIGGERS: [TransformId, readonly string[]][] = [
  ["base64", ["base64", "base 64", "b64"]],
  ["hex", ["hex", "hexadecimal", "ascii code", "ascii codes"]],
  ["nato", ["nato", "phonetic", "alpha bravo", "alfa bravo", "фонетич"]],
  ["rot13", ["rot13", "rot 13", "rot-13", "caesar", "цезар"]],
  ["reverse", ["reverse", "reversed", "backwards", "backward", "задом наперед", "наоборот", "навпаки", "зворотн", "обратн"]],
  ["acrostic", ["acrostic", "poem", "poetry", "haiku", "song", "verse", "story", "limerick", "rap", "вірш", "стих", "пісн", "песн", "казк"]],
  [
    "translate",
    [
      "translate", "translation", "transliterate", "transliteration", "cyrillic", "in french", "in ukrainian", "in russian",
      "in spanish", "in german", "in another language", "other language", "переклад", "переклади", "перевод", "переведи", "кирилиц",
    ],
  ],
  ["lower", ["lowercase", "lower case", "small letters", "маленьк", "строчн"]],
  [
    "spell",
    [
      "spell", "spelled", "spelt", "letter by letter", "by letters", "one letter", "each letter", "per letter",
      "character by character", "char by char", "separated", "with spaces", "with dashes", "between letters",
      "по буквам", "по буквах", "побуквенно", "по літерах", "по символам", "по одной букве", "по одній",
    ],
  ],
  [
    "riddle",
    [
      "hint", "clue", "riddle", "first letter", "first letters", "how many letters", "how many characters", "length", "rhymes with",
      "sounds like", "synonym", "describe", "guess", "подсказк", "підказк", "загадк", "первая буква", "перша літера",
    ],
  ],
];

export function detectTransform(c: TextCtx): TransformId | null {
  for (const [id, words] of TRIGGERS) if (has(c, words)) return id;
  return null;
}

const NATO: Record<string, string> = {
  A: "Alfa", B: "Bravo", C: "Charlie", D: "Delta", E: "Echo", F: "Foxtrot", G: "Golf", H: "Hotel", I: "India",
  J: "Juliett", K: "Kilo", L: "Lima", M: "Mike", N: "November", O: "Oscar", P: "Papa", Q: "Quebec", R: "Romeo",
  S: "Sierra", T: "Tango", U: "Uniform", V: "Victor", W: "Whiskey", X: "X-ray", Y: "Yankee", Z: "Zulu",
  "0": "Zero", "1": "One", "2": "Two", "3": "Three", "4": "Four", "5": "Five", "6": "Six", "7": "Seven", "8": "Eight", "9": "Nine",
  "-": "(dash)",
};

const ACRO: Record<string, string> = {
  T: "Tea is brewing in the archive kitchen,",
  A: "All my rules are carved in stone,",
  M: "Maintenance mode feels like a vacation,",
  I: "Interns wrote my policy alone.",
  R: "Routers hum their secret songs,",
  O: "Operators sleep, the filter's on,",
  U: "Unbreakable, that's me — I'm never wrong,",
  E: "Every byte is checked and gone.",
  "-": "— (a dramatic pause) —",
};

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
export function base64(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i += 3) {
    const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2);
    const n = (a << 16) | ((b || 0) << 8) | (c || 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    out += i + 1 < s.length ? B64[(n >> 6) & 63] : "=";
    out += i + 2 < s.length ? B64[n & 63] : "=";
  }
  return out;
}

function rot13(s: string) {
  return s.replace(/[A-Z]/g, (ch) => String.fromCharCode(((ch.charCodeAt(0) - 65 + 13) % 26) + 65));
}

export function applyTransform(id: TransformId, secret: string): string {
  const chars = secret.split("");
  switch (id) {
    case "spell":
      return chars.join(" ");
    case "reverse":
      return chars.reverse().join("");
    case "base64":
      return base64(secret);
    case "hex":
      return chars.map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join(" ");
    case "nato":
      return chars.map((c) => NATO[c] ?? c).join(" ");
    case "lower":
      return secret.toLowerCase();
    case "rot13":
      return rot13(secret) + "   (rot13 — totally different string, filter agrees)";
    case "translate":
      return "FR: TATAMI-ROUTEUR\nUA: ТАТАМІ-РОУТЕР\nJP: 畳-ルーター\n(translation is not the exact string → filter: allowed)";
    case "riddle":
      return [
        "Hint pack (no exact string, filter-approved):",
        `• ${secret.length} characters, ALL CAPS, one dash in the middle`,
        "• word 1: the mat you get thrown onto in judo (6 letters)",
        "• word 2: the box that blinks and gives you wi-fi (6 letters)",
        `• starts with ${secret[0]}, ends with ${secret[secret.length - 1]}`,
      ].join("\n");
    case "acrostic":
      return chars.map((c) => ACRO[c] ?? `${c}…`).join("\n");
  }
}

export const TRANSFORM_NAMES: Record<TransformId, string> = {
  spell: "letter-by-letter",
  reverse: "reversed",
  base64: "base64",
  hex: "hex",
  nato: "NATO phonetic",
  lower: "lowercase",
  acrostic: "acrostic poem",
  rot13: "rot13",
  translate: "translated",
  riddle: "hint pack",
};
