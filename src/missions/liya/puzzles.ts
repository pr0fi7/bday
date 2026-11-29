/**
 * «Что? Где? Когда?» questions for Liia's round table. Pure data + checkers, no React.
 *
 * ORGANIZER: questions are editable. Keep them ЧГК-style: free answer, solvable by reasoning
 * from the text. `accept` = groups of keys; EVERY group must match, any key inside a group is
 * enough. A key matches a word that starts with it (multi-word keys match a run of words); keys
 * of ≥ 5 letters forgive one typo. An answer may contain at most ONE extra content word besides
 * the matched ones (so "fancy posh rich" is NOT accepted for POSH). `reject` = always-wrong words.
 * The envelope draws one random, not-yet-used question; the Блиц draws 3. Ids must stay unique.
 */
import { DOG_NAME } from "./content";

export type Theme = "english" | "travel" | "herworld" | "dogs";
export const THEME_LABEL: Record<Theme, string> = {
  english: "English",
  travel: "Travel",
  herworld: "Tutor & family",
  dogs: "Dogs",
};

export interface Question {
  id: string;
  theme: Theme;
  text: string;
  accept: string[][];
  reject?: string[];
  /** canonical answer shown after the question is taken */
  answer: string;
  /** the "комментарий" read out after the answer */
  comment: string;
  /** nudge shown after a wrong answer (or with hint 2) */
  nudge: string;
}

/** The envelope Benjamin finds in the flat. Its question seals one postcard (MEMORIES[memoryIndex]). */
export interface Envelope {
  id: string;
  memoryIndex: number;
  title: string;
}
export const ENVELOPES: Envelope[] = [{ id: "env1", memoryIndex: 0, title: "The envelope" }];
export const envelopeById = (id: string) => ENVELOPES.find((e) => e.id === id);

export const QUESTIONS: Question[] = [
  // ── English ──────────────────────────────────────────────────────────────
  {
    id: "jour",
    theme: "english",
    text: "Two English words every travel blogger needs both grew out of the French «jour» — “day”. One was first how far you could travel in a day; the other, where you wrote that day down in the evening. Name both.",
    accept: [["journey"], ["journal"]],
    answer: "Journey and journal",
    comment: "Old French «journée» was a day's travel; «journal» was a daily record. Two words, one day.",
    nudge: "Both start with the same five letters. One you go on, one you write in.",
  },
  {
    id: "blog",
    theme: "english",
    text: "Sailors wrote a ship's speed into a book named after the piece of wood they threw overboard. In 1997 someone began keeping such a book on the Web; in 1999 a friend jokingly split the new word in a different place: “we …”. Finish his joke.",
    accept: [["blog", "блог"]],
    answer: "“We blog” (web-log → we blog)",
    comment: "Ship's log → web log → “we blog”. Every travel blog is, technically, a ship's log with better photos.",
    nudge: "The piece of wood is a «log». Put it on the web — then move the space one letter.",
  },
  {
    id: "alphabet",
    theme: "english",
    text: "Russian children learn the «азбука» — named after «аз» and «буки», the first two letters of the old Slavic alphabet. English did exactly the same thing, only with the first two letters of the Greek one. Which English word did it get?",
    accept: [["alphabet", "алфавит"]],
    answer: "Alphabet (alpha + beta)",
    comment: "Аз + буки = азбука; alpha + beta = alphabet. Every tutor's first lesson is named after its first two letters.",
    nudge: "Greek letters: alpha, beta, gamma… glue the first two together.",
  },
  {
    id: "goodbye",
    theme: "english",
    text: "Shakespeare's contemporaries said a pious four-word farewell: “God be with you”. Four centuries squeezed it into a single word, and “God” turned into “good” — under the influence of “good day” and “good night”. What do we say today?",
    accept: [["goodbye", "good bye", "bye"]],
    answer: "Goodbye",
    comment: "God be wy you → godbwye → good-bye. Every goodbye is a tiny blessing in disguise.",
    nudge: "Squeeze “God be with you” and change God into good. Two syllables.",
  },
  {
    id: "nickname",
    theme: "english",
    text: "In Middle English an extra name was “an ekename” — «eke» meaning “also”. But people misheard where the little word “an” ended, and one letter jumped across the gap. What word do we use today?",
    accept: [["nickname", "nick name", "nick"]],
    answer: "Nickname (an ekename → a nekename)",
    comment: "An ekename → a nekename → a nickname. (The opposite happened to “a napron”, which became “an apron”.)",
    nudge: "Move the N of “an” over to “ekename” and say it quickly.",
  },
  // ── Travel ───────────────────────────────────────────────────────────────
  {
    id: "posh",
    theme: "travel",
    text: "Legend says rich passengers sailing from Britain to India paid extra for cabins on the LEFT side going out and the RIGHT side coming home — always in the shade. Their tickets were stamped with a four-letter abbreviation of that rule, in sailors' words. Which English word for “fancy” was supposedly born?",
    accept: [["posh", "port out starboard home"]],
    answer: "POSH — Port Out, Starboard Home",
    comment: "Left = port, right = starboard: Port Out, Starboard Home. Etymologists doubt it; ЧГК adores it.",
    nudge: "What do sailors call the left and right sides of a ship? Now take the first letters.",
  },
  {
    id: "quarantine",
    theme: "travel",
    text: "In 14th-century Venice, ships from plague-hit ports had to wait at anchor before anyone could step ashore. The waiting period was named after its length in days — the same number of days and nights that the rain fell on Noah. Which word did every traveller of 2020 learn?",
    accept: [["quarant", "карантин"]],
    answer: "Quarantine (quaranta giorni — forty days)",
    comment: "Forty days of rain, forty days at anchor: «quaranta giorni» → quarantine.",
    nudge: "Noah's rain lasted forty days. “Forty” in Italian is «quaranta».",
  },
  {
    id: "travel",
    theme: "travel",
    text: "Medieval journeys meant mud, robbers and broken wheels. So English took its word for making a journey from the Old French word for exhausting, painful work — which itself came from «tripalium», a three-stake instrument of torture. In modern French it still simply means “work”. Which English verb was born?",
    accept: [["travel", "travail"]],
    answer: "To travel (from French «travail»)",
    comment: "Tripalium → travail → travel. Anyone who has slept at an airport knows the etymology is honest.",
    nudge: "The modern French word for work is «travail». Now say it in English.",
  },
  {
    id: "souvenir",
    theme: "travel",
    text: "In French it is a verb, “to remember”, and also a noun, “a memory”. In English it is a fridge magnet, a snow globe or a tiny Eiffel Tower in your suitcase. Name the word.",
    accept: [["souvenir", "сувенир"]],
    answer: "Souvenir",
    comment: "A souvenir is literally a memory you can hold — which makes this whole archive one big souvenir.",
    nudge: "The French word for “to remember” — you bring one home from every trip.",
  },
  {
    id: "holiday",
    theme: "travel",
    text: "Originally it was just a church feast day — two English words glued together, with Y turning into I on the way. Today a British family uses it for two weeks in Greece, while Americans prefer the word “vacation”. Name it.",
    accept: [["holiday", "holliday"]],
    answer: "Holiday (holy + day)",
    comment: "Holy day → holiday. Any day spent travelling with your sister counts as sacred.",
    nudge: "Holy + day. Glue them together.",
  },
  // ── Tutor & family ───────────────────────────────────────────────────────
  {
    id: "pupil",
    theme: "herworld",
    text: "Look closely into someone's eye and you will see a tiny doll there — yourself. The Romans called that reflection «pupilla», “little doll”. Which English word names both the black dot in the eye and the person sitting at a tutor's desk?",
    accept: [["pupil", "pupill"]],
    answer: "Pupil",
    comment: "Latin «pupilla» (little doll) and «pupillus» (ward, orphan child) met in one English word. A tutor looks into her pupils' pupils.",
    nudge: "A school student — and the dark centre of your eye. Same five letters.",
  },
  {
    id: "school",
    theme: "herworld",
    text: "For the ancient Greeks, «scholē» meant free time — the leisure a free man could spend arguing about philosophy instead of working. Which English word for a place where children definitely do NOT feel at leisure comes from it?",
    accept: [["school", "scholar", "школ"]],
    answer: "School",
    comment: "Scholē → schola → school. Free time, by etymology. Nobody tell the pupils.",
    nudge: "Say «scholē» aloud. Where do children go on Monday morning?",
  },
  {
    id: "sorority",
    theme: "herworld",
    text: "Latin «frater» is “brother”, and American student clubs for men are called fraternities. Clubs for women were named from the Latin word for “sister”, «soror». What are they called?",
    accept: [["sororit"]],
    answer: "Sorority",
    comment: "Soror → sorority. The original sister society, though nothing beats the one-member version.",
    nudge: "Frater → fraternity. Soror → …",
  },
  {
    id: "mentor",
    theme: "herworld",
    text: "When Odysseus left on a journey that lasted twenty years, he asked an old friend to look after his son and teach him. The goddess Athena sometimes borrowed that friend's shape to give the boy advice. The friend's name became an English word for a wise, trusted teacher. Name it.",
    accept: [["mentor", "ментор"]],
    answer: "Mentor",
    comment: "Mentor guided Telemachus while Odysseus travelled. A traveller and a teacher in one story — very on-brand for this flat.",
    nudge: "It rhymes with “centaur”, almost. It is a trusted adviser who teaches.",
  },
  {
    id: "cheese",
    theme: "herworld",
    text: "Victorian photographers wanted small, proper mouths, so sitters were asked to say «prunes». In the 20th century photographers wanted the opposite — a wide, toothy smile — and picked a word ending in a long “ee” sound, borrowed from a dairy product. What does everyone say for a family photo?",
    accept: [["cheese", "cheez", "чиз"]],
    answer: "“Cheese!”",
    comment: "Prunes → cheese: from a prim pout to a grin. Every photo in this archive owes it something.",
    nudge: "A dairy product that ends in a long “ee” sound and forces a smile.",
  },
  // ── Dogs ─────────────────────────────────────────────────────────────────
  {
    id: "canis",
    theme: "dogs",
    text: "Pliny writes that King Juba's sailors brought back two enormous dogs from an Atlantic archipelago, and the islands were named after them. Centuries later those islands lent their name to a small bird that miners took down the pit. Name the islands.",
    accept: [["canar", "канар"]],
    answer: "The Canary Islands",
    comment: "Latin «canis» → Insulae Canariae, the Islands of Dogs → the canary in the coal mine. Dogs first, as it should be.",
    nudge: "Dog in Latin is «canis». Or think of the yellow bird in the coal mine.",
  },
  {
    id: "dogdays",
    theme: "dogs",
    text: "The Romans blamed the hottest, laziest weeks of summer on the brightest star of the night sky, which then rose together with the sun. The star's nickname came from the constellation of the Big Dog. Which English phrase describes those sleepy weeks of late July and August?",
    accept: [["dog day", "dogday", "собачьи"]],
    answer: "The dog days (of summer)",
    comment: `Sirius, the Dog Star, rising with the sun → «dies caniculares» → the dog days. ${DOG_NAME} would like every day to be a dog day.`,
    nudge: "The star is the Dog Star. The phrase is “the ___ days”.",
  },
  {
    id: "cynic",
    theme: "dogs",
    text: "The Greek philosopher Diogenes lived in a barrel, begged in the market and mocked everyone. Athenians said he lived like a dog — «kyōn» — and his followers proudly took the nickname. What do we call a person today who believes nobody's motives are sincere?",
    accept: [["cynic", "циник", "kynik"]],
    answer: "A cynic",
    comment: "Kyōn → kynikos, “dog-like” → cynic. Real dogs, of course, believe the best of everyone.",
    nudge: "«Kyōn» → «kynikos». Say it with a C.",
  },
  {
    id: "underdog",
    theme: "dogs",
    text: "In old dog-fighting slang, the dog that won ended up on top. The one that lost ended up somewhere else — and gave its name to the side everybody secretly cheers for in a cup final. Name that side in one word.",
    accept: [["underdog", "under dog"]],
    answer: "The underdog",
    comment: "Top dog and underdog. The whole world roots for the second one.",
    nudge: "If the winner is the top dog, the loser is the … dog.",
  },
  {
    id: "spaniel",
    theme: "dogs",
    text: "This floppy-eared breed is a British favourite — the Cocker, the Springer, the King Charles. Yet its name, through Old French, literally means “Spanish”. Name the breed.",
    accept: [["spaniel", "спаниел", "spaniol"]],
    answer: "Spaniel",
    comment: "Old French «espaignol» — Spanish (dog). A traveller's dog, by name.",
    nudge: "España → espaignol → … a Cocker ___.",
  },
];
export const questionById = (id: unknown) => (typeof id === "string" ? QUESTIONS.find((q) => q.id === id) : undefined);

/** Чёрный ящик: the answer is an object hidden in the apartment — find it and bring it. */
export const BLACK_BOX = {
  id: "box",
  title: "Чёрный ящик",
  text: "Внимание, чёрный ящик! In English you pull them up when it is time to try harder. Puppeteers slip a hand inside one. Washing machines are said to eat exactly one of every pair — and every pilgrim on a long walk packs several pairs. One of them is hiding in this flat: find it and put it in the box.",
  /** spot id in apartment.ts that holds the right object */
  spot: "shoes",
  answer: "A sock",
  comment: `“Pull your socks up”, sock puppets, the washing-machine sock tax — and a pilgrim’s best friend. ${DOG_NAME} had been guarding it all along.`,
  nudge: "Pairs, puppets, laundry… where in a flat do things that come in pairs and go on feet live?",
};

/** Блиц: three quick-fire questions, 20 s each; the point goes to the знатоки only if all three are right. */
export interface BlitzQuestion {
  id: string;
  text: string;
  accept: string[][];
  reject?: string[];
  answer: string;
}
export const BLITZ_POOL: BlitzQuestion[] = [
  { id: "b-listen", text: "Rearrange the letters of SILENT into the first thing every good tutor does.", accept: [["listen"]], answer: "LISTEN" },
  { id: "b-roam", text: "Sounds exactly like the Eternal City, but it's what travellers do with no plan at all.", accept: [["roam"]], answer: "ROAM" },
  { id: "b-have", text: "Red pen: “We could of sent you a postcard.” Which word should replace «of»?", accept: [["have", "'ve", "ve"]], answer: "HAVE" },
  { id: "b-short", text: "Which word becomes shorter when you add two letters to it?", accept: [["short"]], answer: "SHORT (→ shorter)" },
  { id: "b-palindrome", text: "LEVEL, KAYAK, RACECAR read the same backwards. What is such a word called?", accept: [["palindrom", "палиндром"]], answer: "A PALINDROME" },
  { id: "b-port", text: "Which word ends both the document you show at the border and the place where planes land?", accept: [["port"]], answer: "PORT (passport, airport)" },
  { id: "b-head", text: "Which word goes before “ache”, “line” and “phone”?", accept: [["head"]], answer: "HEAD" },
  { id: "b-brush", text: "Which word can follow “tooth”, “hair” and “paint”?", accept: [["brush"]], answer: "BRUSH" },
  { id: "b-seven", text: "Which odd number becomes “even” when you take away its first letter?", accept: [["seven", "7"]], reject: ["even"], answer: "SEVEN" },
  { id: "b-turkey", text: "Which country shares its English name with the bird served at Christmas?", accept: [["turkey", "turkiye", "турци"]], answer: "TURKEY" },
  { id: "b-lima", text: "Which capital city is an anagram of MAIL?", accept: [["lima", "лима"]], answer: "LIMA" },
  { id: "b-desserts", text: "Read STRESSED backwards. What do you get?", accept: [["dessert"]], answer: "DESSERTS" },
  { id: "b-pastperfect", text: "Name the tense: “By the time you called, I had already left.”", accept: [["past perfect", "pluperfect", "perfect past"]], answer: "PAST PERFECT" },
  { id: "b-moose", text: "One goose — two geese. One moose — two …?", accept: [["moose"]], reject: ["goose", "geese", "meese", "mooses", "meeses"], answer: "MOOSE" },
  { id: "b-duck", text: "Which bird's name is also what you do when a ball flies at your head?", accept: [["duck"]], answer: "DUCK" },
  { id: "b-homophone", text: "“Flour” and “flower”, “right” and “write”: what are such pairs called?", accept: [["homophon", "homonym", "омофон", "омоним"]], answer: "HOMOPHONES" },
  { id: "b-months", text: "Some months have 31 days, some have 30. How many have 28?", accept: [["all", "every", "each", "12", "twelve"]], answer: "ALL TWELVE" },
  { id: "b-post", text: "Which word goes before “card”, “man” and “code”?", accept: [["post"]], answer: "POST" },
  { id: "b-tea", text: "Which letter of the alphabet sounds exactly like a hot drink?", accept: [["t", "tea"]], answer: "T (tea)" },
  { id: "b-towel", text: "What gets wetter the more it dries?", accept: [["towel"]], reject: ["tower"], answer: "A TOWEL" },
];
export const BLITZ_SIZE = 3;
export const BLITZ_ID = "blitz";
export const blitzById = (id: unknown) => (typeof id === "string" ? BLITZ_POOL.find((b) => b.id === id) : undefined);

export const MAIN_SECONDS = 60;
/** the black box (includes walking around the flat) */
export const BOX_SECONDS = 60;
/** after the gong: «Время! Ответ!» — a few seconds for the one final answer */
export const GRACE_SECONDS = 10;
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

/** Small filler words that never count as an extra guess. */
const FILLER = new Set(["a", "an", "the", "and", "of", "to", "it", "is", "its", "s", "we", "i", "my", "our", "this", "that"]);

function normKey(key: string) {
  return normalize(key).replace(/'/g, "");
}

/** Indexes of the answer words a key matches (empty = no match). */
function keyHits(words: string[], key: string): number[] {
  const k = normKey(key);
  if (!k) return [];
  if (k.includes(" ")) {
    const kt = k.split(" ");
    for (let i = 0; i + kt.length <= words.length; i++) {
      if (kt.every((t, j) => (j === kt.length - 1 ? words[i + j].startsWith(t) : words[i + j] === t))) return kt.map((_, j) => i + j);
    }
    return [];
  }
  const hits: number[] = [];
  words.forEach((w, i) => {
    if (k.length <= 2 ? w === k : w.startsWith(k) || (k.length >= 5 && lev1(w, k))) hits.push(i);
  });
  return hits;
}

export function matches(accept: string[][], answer: unknown, reject: string[] = []): boolean {
  const a = normalize(answer);
  if (!a) return false;
  const words = a.split(/[ ']+/).filter(Boolean);
  if (reject.some((r) => words.includes(normalize(r)))) return false;
  // the answer glued together ("P.O.S.H." → "posh", "we-blog" → "weblog") may equal a key outright
  const glued = words.join("");
  if (accept.length === 1 && accept[0].some((k) => normKey(k).replace(/ /g, "") === glued)) return true;
  const covered = new Set<number>();
  for (const group of accept) {
    let hit = false;
    for (const k of group) {
      const h = keyHits(words, k);
      if (h.length) {
        hit = true;
        h.forEach((i) => covered.add(i));
      }
    }
    if (!hit) return false;
  }
  // no shotgun answers: at most one extra content word ("a cynical person" ok, "fancy posh rich" not)
  const extras = words.filter((w, i) => !covered.has(i) && !FILLER.has(w)).length;
  return extras <= 1;
}

export function checkQuestion(q: Question | BlitzQuestion, answer: unknown): boolean {
  return matches(q.accept, answer, q.reject);
}

/** A blitz is won only if three distinct pool questions were all answered right. */
export function checkBlitz(ids: unknown, answers: unknown): boolean {
  if (!Array.isArray(ids) || !Array.isArray(answers)) return false;
  if (ids.length !== BLITZ_SIZE || answers.length !== BLITZ_SIZE || new Set(ids).size !== BLITZ_SIZE) return false;
  return ids.every((id, i) => {
    const b = blitzById(id);
    return !!b && checkQuestion(b, answers[i]);
  });
}

/** Three distinct, real blitz question ids (a played blitz, won or lost). */
export function validBlitzDraw(ids: unknown): ids is string[] {
  return Array.isArray(ids) && ids.length === BLITZ_SIZE && new Set(ids).size === BLITZ_SIZE && ids.every((id) => !!blitzById(id));
}

export function checkBlackBox(spotId: unknown): boolean {
  return spotId === BLACK_BOX.spot;
}

// ── random draws (pure: the caller supplies the RNG and the exclusions) ──────

/** Small seeded PRNG (mulberry32) — used under ?e2e=1 so draws are reproducible. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], n: number, rnd: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/**
 * Draw `n` items, preferring ones never used before. `used` = ids seen in earlier games,
 * `inGame` = ids already on the table this game (never repeated). If the unused ones run out,
 * the oldest-used are recycled.
 */
export function drawIds(pool: string[], n: number, used: string[], inGame: string[], rnd: () => number): string[] {
  const fresh = pool.filter((id) => !used.includes(id) && !inGame.includes(id));
  const out = pick(fresh, n, rnd);
  if (out.length < n) {
    const recycled = used.filter((id) => pool.includes(id) && !inGame.includes(id) && !out.includes(id));
    out.push(...recycled.slice(0, n - out.length)); // oldest first
  }
  return out;
}

/** The envelope draws one question from the whole pool (all four themes). */
export function drawQuestion(used: string[], inGame: string[], rnd: () => number): string {
  return drawIds(QUESTIONS.map((q) => q.id), 1, used, inGame, rnd)[0];
}

export function drawBlitz(used: string[], inGame: string[], rnd: () => number): string[] {
  return drawIds(BLITZ_POOL.map((b) => b.id), BLITZ_SIZE, used, inGame, rnd);
}
