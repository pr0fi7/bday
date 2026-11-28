/**
 * «Что? Где? Когда?» questions for Liya's round table. Pure data + checkers, no React.
 *
 * ╔════════════════════════════════════════════════════════════════════════╗
 * ║  ORGANIZER: questions are editable. Keep them ЧГК-style: free answer,  ║
 * ║  solvable by reasoning from the text. `accept` = groups of keys; EVERY ║
 * ║  group must match, any key inside a group is enough. A key matches if  ║
 * ║  a word of the answer starts with it (or the answer contains it, for   ║
 * ║  multi-word keys); keys ≥ 5 letters also forgive one typo.             ║
 * ╚════════════════════════════════════════════════════════════════════════╝
 */
import { DOG_NAME } from "./content";

export interface Question {
  id: string;
  /** index into MEMORIES — the postcard sealed in this envelope */
  memoryIndex: number;
  /** label on the round table */
  title: string;
  text: string;
  accept: string[][];
  /** canonical answer shown after the question is taken */
  answer: string;
  /** the "комментарий" read out after the answer */
  comment: string;
  /** nudge shown after a wrong answer */
  nudge: string;
}

export const QUESTIONS: Question[] = [
  {
    id: "jour",
    memoryIndex: 0,
    title: "Envelope Nº1",
    text: "Two English words every travel blogger needs both grew out of the French «jour» — “day”. One was first how far you could travel in a day; the other, where you wrote that day down in the evening. Name both.",
    accept: [["journey"], ["journal"]],
    answer: "Journey and journal",
    comment: "Old French «journée» was a day's travel; «journal» was a daily record. Two words, one day.",
    nudge: "Both start with the same five letters. One you go on, one you write in.",
  },
  {
    id: "canis",
    memoryIndex: 1,
    title: "Envelope Nº2",
    text: "Pliny writes that King Juba's sailors brought back two enormous dogs from an Atlantic archipelago, and the islands were named after them. Centuries later those islands lent their name to a small bird that miners took down the pit. Name the islands.",
    accept: [["canar", "канар"]],
    answer: "The Canary Islands",
    comment: "Latin «canis» → Insulae Canariae, the Islands of Dogs → the canary in the coal mine. Dogs first, as it should be.",
    nudge: "Dog in Latin is «canis». Or think of the yellow bird in the coal mine.",
  },
  {
    id: "posh",
    memoryIndex: 2,
    title: "Envelope Nº3",
    text: "Legend says rich passengers sailing from Britain to India paid extra for cabins on the LEFT side going out and the RIGHT side coming home — always in the shade. Their tickets were stamped with a four-letter abbreviation of that rule, in sailors' words. Which English word for “fancy” was supposedly born?",
    accept: [["posh", "port out starboard home"]],
    answer: "POSH — Port Out, Starboard Home",
    comment: "Left = port, right = starboard: Port Out, Starboard Home. Etymologists doubt it; ЧГК adores it.",
    nudge: "What do sailors call the left and right sides of a ship? Now take the first letters.",
  },
  {
    id: "blog",
    memoryIndex: 3,
    title: "Envelope Nº4",
    text: "Sailors wrote a ship's speed into a book named after the piece of wood they threw overboard. In 1997 someone began keeping such a book on the Web; in 1999 a friend jokingly split the new word in a different place: “we …”. Finish his joke.",
    accept: [["blog", "блог"]],
    answer: "“We blog” (web-log → we blog)",
    comment: "Ship's log → web log → “we blog”. Every travel blog is, technically, a ship's log with better photos.",
    nudge: "The piece of wood is a «log». Put it on the web — then move the space one letter.",
  },
];

/** Чёрный ящик: the answer is an object hidden in the apartment — find it and bring it. */
export const BLACK_BOX = {
  id: "box",
  title: "Чёрный ящик",
  text: "Внимание, чёрный ящик! In English you pull them up when it is time to try harder. Puppeteers slip a hand inside one. Washing machines are said to eat exactly one of every pair. One of them is hiding in this flat — find it and bring it to the table.",
  /** spot id in apartment.ts that holds the right object */
  spot: "shoes",
  answer: "A sock",
  comment: `“Pull your socks up”, sock puppets, the washing-machine sock tax. And ${DOG_NAME} had been guarding it all along.`,
  nudge: "Pairs, puppets, laundry… where in a flat do things that come in pairs and go on feet live?",
};

/** Блиц: three quick-fire questions; the point goes to the знатоки only if all three are clean. */
export interface BlitzQuestion {
  text: string;
  accept: string[][];
  answer: string;
}
export const BLITZ: BlitzQuestion[] = [
  { text: "Rearrange the letters of SILENT into the first thing every good tutor (and sister) does.", accept: [["listen"]], answer: "LISTEN" },
  { text: "Sounds exactly like the Eternal City, but it's what travellers do when they have no plan at all.", accept: [["roam"]], answer: "ROAM" },
  { text: "Red pen time: “We could of sent you a postcard.” Which word should replace «of»?", accept: [["have", "'ve", "ve"]], answer: "HAVE" },
];
export const BLITZ_ID = "blitz";

export const MAIN_SECONDS = 60;
export const BLITZ_SECONDS = 20;

// ── answer checking ─────────────────────────────────────────────────────────

export function normalize(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’`]/g, "'")
    .replace(/[^a-z0-9а-яёіїєґ' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function lev1(a: string, b: string): boolean {
  // true if edit distance(a, b) <= 1
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function keyMatches(ans: string, key: string): boolean {
  const k = normalize(key).replace(/'/g, "");
  if (!k) return false;
  if (k.includes(" ")) return ans.includes(k);
  const words = ans.split(/[ ']+/).filter(Boolean);
  if (k.length <= 2) return words.includes(k);
  // also try the answer glued together ("we-blog" → "weblog")
  const glued = ans.replace(/[ ']/g, "");
  return words.some((w) => w.startsWith(k) || (k.length >= 5 && lev1(w, k))) || glued === k;
}

export function matches(accept: string[][], answer: unknown): boolean {
  const a = normalize(answer);
  if (!a) return false;
  return accept.every((group) => group.some((k) => keyMatches(a, k)));
}

export function checkQuestion(q: Question, answer: unknown): boolean {
  return matches(q.accept, answer);
}

export function checkBlitz(answers: unknown): boolean {
  return Array.isArray(answers) && answers.length === BLITZ.length && BLITZ.every((b, i) => matches(b.accept, answers[i]));
}

export function checkBlackBox(spotId: unknown): boolean {
  return spotId === BLACK_BOX.spot;
}
