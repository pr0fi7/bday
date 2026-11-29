/**
 * Stage 3 — "send a raven". The dragon only calms down when it receives a CLEAR message:
 *   1. names a feeling ("I feel …"),
 *   2. says why ("… because …"),
 *   3. says what you'd like ("I'd like …", "could you …"),
 *   and does not throw blame ("you always…", insults).
 * This file holds the deterministic offline classifier + dragon replies + gentle feedback. It is deliberately
 * generous (natural phrasing, typos-light, English plus a small Ukrainian/Russian lexicon). An optional
 * server-side Claude classification (src/app/api/valeria/raven) fills the SAME schema; validate.ts never trusts
 * it blindly: an AI reading only counts when it is consistent with the text (`aiConsistent`).
 */

export interface RavenClass {
  /** the feeling word that was named ("" if none) */
  feeling: string;
  names_feeling: boolean;
  gives_reason: boolean;
  makes_request: boolean;
  blames: boolean;
}

export const MIN_LEN = 20;
export const MAX_LEN = 600;
/** A real letter, not a keyword list: at least this many words. */
export const MIN_WORDS = 6;

export function wordCount(s: string): number {
  return s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Feeling words that count on their own (with a first-person writer somewhere in the letter). */
const FEELINGS = [
  "happy", "glad", "sad", "unhappy", "upset", "angry", "mad", "furious", "annoyed", "irritated", "frustrated",
  "disappointed", "hurt", "lonely", "left out", "let down", "ignored", "excluded", "worried", "scared", "afraid",
  "nervous", "anxious", "stressed", "overwhelmed", "confused", "embarrassed", "ashamed", "jealous", "grateful",
  "thankful", "proud", "excited", "hopeful", "relieved", "heartbroken", "miserable", "sorry", "helpless",
  "unappreciated", "disrespected", "insecure", "tired", "exhausted", "calm", "touched", "moved", "curious", "bored",
  "betrayed", "rejected", "offended", "shocked", "surprised", "uneasy", "uncomfortable", "content", "joyful",
  "bummed", "gutted", "devastated", "crushed", "saddened", "hangry", "guilty", "terrified", "frightened",
  "lost", "miss", "missing you", "missed you", "hurts", "hurting", "sadness", "worry", "regret", "pleased", "delighted",
  "thrilled", "insulted", "neglected", "forgotten", "invisible", "unseen", "unheard", "unimportant", "abandoned",
  "isolated", "alone", "concerned", "vulnerable", "hopeless", "discouraged", "awkward", "homesick", "left behind",
  "unsure", "uncertain", "torn", "sorrow", "upsetting", "saddens", "sadder", "happier", "heavy hearted", "heavy-hearted",
];
/** Softer words that only count right after "I feel / I'm / it makes me" (+ optional "so", "a bit"…). */
const SOFT_FEELINGS = ["bad", "down", "low", "blue", "awful", "terrible", "horrible", "rotten", "silly", "stupid", "weird", "empty", "small", "unwanted", "unloved", "sick", "off", "uncomfortable", "not okay", "not ok", "not great", "not good"];

const FIRST_PERSON = /\b(i|i'm|im|me|my|myself|we|we're|us|our)\b/;
const FEEL_VERB = String.raw`(?:i\s+feel|i\s+felt|i'?m\s+feeling|i\s+am\s+feeling|we\s+feel|we\s+felt|feeling|i'?m|i\s+am|i\s+was|we'?re|we\s+are|we\s+were|makes?\s+me|made\s+me|making\s+me|makes?\s+us|made\s+us|leaves\s+me|left\s+me)`;
const ADVERBS = String.raw`(?:(?:so|really|very|a\s+bit|a\s+little|a\s+little\s+bit|kinda|kind\s+of|sort\s+of|quite|pretty|super|totally|honestly|just|truly|extremely|incredibly|rather|somewhat)\s+)*`;
const SOFT_RE = new RegExp(String.raw`\b${FEEL_VERB}\s+${ADVERBS}(${SOFT_FEELINGS.join("|")})\b`);

/** Explicit "why" connectors anywhere in the letter. */
const REASON =
  /\b(because|cause|'cause|cuz|coz|bc|since|when|whenever|after|due to|now that|ever since|that's why|that is why|the reason)\b/;
/** A connector right after the feeling word: "sad THAT…", "upset ABOUT…", "sad TO see…". */
const FEELING_LINK = /^\s*(that|about|to|without|for|of|over|at|with|seeing|hearing|as|how|the|this|our|my|we|you|nobody|no one|there)\b\s+\S+/;

const REQUEST = new RegExp(
  [
    String.raw`\b(?:i|we)(?:'?d|\s+would)\s+(?:really\s+|so\s+|very\s+much\s+|just\s+|honestly\s+)?(?:like|love|appreciate|prefer|want|be\s+(?:happy|glad|grateful|thankful))`,
    String.raw`\b(?:i|we)\s+(?:really\s+|just\s+)?(?:want|wish|need|hope|ask)`,
    String.raw`\bi'?m\s+asking`,
    String.raw`\b(?:could|can|would|will)\s+(?:you|u|ya|we)\b`,
    String.raw`\bplea+se\b|\bpl[sz]\b`,
    String.raw`\blet'?s\b|\blet\s+us\b|\bshall\s+we\b|\bhow\s+about\b|\bwhat\s+if\b`,
    String.raw`\bwould\s+(?:be|mean)\s+(?:so\s+|really\s+)?(?:nice|great|lovely|amazing|awesome|cool|wonderful|a\s+lot)`,
    String.raw`\bit\s+would\s+(?:be|mean)\b|\bwould\s+it\s+be\s+possible\b`,
    String.raw`\byou(?:'re|\s+are)\s+(?:very\s+|so\s+|more\s+than\s+)?welcome\s+to\b|\bfeel\s+free\s+to\b|\byou\s+(?:can|could|may)\s+(?:join|come|have|share|sit|stay|eat|bring|give|celebrate)\b`,
    String.raw`(?:^|[.!?,;]\s*|\band\s+|\bjust\s+|\bnow\s+)(?:bring|give|return|put|hand|send|come|join|share|carry)\b`,
    String.raw`\bjoin\s+us\b|\bcome\s+(?:back|and|join|with|to|celebrate|over|party)\b|\b(?:bring|give|put|send|hand)\s+(?:it|them|the|our|my|us|me|everything|all|those|that|this)\b`,
  ].join("|"),
);

/** Lines that are only greeting / signature, never the "why". */
const GREETING = /^(dear|hi|hey|hello|yo|greetings|love|with love|lots of love|yours|from|best|regards|kind regards|sincerely|cheers|xo|xoxo|p\.?s)\b/;

const INSULT = "stupid|idiot|dumb|moron|greedy|fat|ugly|lazy|selfish|useless|disgusting|horrible|evil|nasty|thieving|filthy|pathetic|awful|terrible|bad|worst|jerk|loser|thief|monster|brat|pig";
const BLAME = new RegExp(
  [
    String.raw`\byou\s+always\b`,
    String.raw`\byou\s+never\b(?!\s+(?:got|get|were|was|had|received|been|even\s+got|knew|heard|saw|meant))`,
    String.raw`(?<!not\s|n't\s|isn't\s|wasn't\s)\b(?:all\s+)?your\s+fault\b`,
    String.raw`\b(?:i\s+)?blame\s+you\b`,
    String.raw`\bhow\s+dare\s+you\b`,
    String.raw`\byou\s+(?:ruined|wrecked|destroyed)\b`,
    String.raw`\bshut\s+up\b`,
    String.raw`\byou(?:'re|\s+are|r)?\s+(?:such\s+|so\s+|a\s+|an\s+|the\s+|just\s+|really\s+|total\s+|complete\s+)*(?:\w+\s+)?(?:${INSULT})\b`,
    String.raw`\b(?:${INSULT})\s+(?:dragon|lizard|beast|worm|snake|creature|reptile|thing)\b`,
    String.raw`\blizard\s+brain\b`,
  ].join("|"),
);

// ───────────── Ukrainian / Russian (small, stem-based; \b does not work for Cyrillic, so custom boundaries) ─────────────
const B = String.raw`(?<![\p{L}])`;
const E = String.raw`(?![\p{L}])`;
const stems = (xs: string[]) => new RegExp(`${B}(?:${xs.join("|")})\\p{L}*`, "u");
const words = (xs: string[]) => new RegExp(`${B}(?:${xs.join("|")})${E}`, "u");
const FIRST_PERSON_CYR = words(["я", "мені", "мене", "мій", "моя", "моє", "мої", "ми", "нам", "нас", "наш", "наша", "наші", "мне", "меня", "мой", "мы", "наше"]);
const FEELINGS_CYR = stems([
  "сумн", "сумую", "сумува", "засмуч", "грустн", "грущу", "печал", "смутн", "ображен", "ображе", "образил", "обидн", "обижен",
  "самотн", "одинок", "радий", "рада", "радіс", "радост", "щасли", "счастли", "боюс", "боюсь", "страшн", "тривож", "тревож",
  "хвилю", "волну", "переживаю", "нервую", "нервнич", "сердит", "сержус", "розлюч", "роздрат", "раздраж", "злюс", "злюсь",
  "розчаров", "разочаров", "расстро", "соромн", "сором", "стыдн", "скуча", "нудно", "шкода", "жаль", "жалко", "вдячн",
  "благодар", "втомил", "устал", "покинут", "забут", "забыт", "непотрібн", "ненужн", "прикро", "досадн", "гірко", "горько",
  "почуваю", "чувствую себя", "відчуваю",
]);
const REASON_CYR = words(["бо", "тому що", "тому", "через те", "через", "оскільки", "адже", "коли", "після того", "так як", "потому что", "потому", "так как", "из-за", "когда", "ведь", "поскольку", "що", "что"]);
const REQUEST_CYR = stems([
  "будь ласка", "будь-ласка", "прошу", "просимо", "чи можеш", "чи не можеш", "чи міг", "чи могла", "можеш", "могли б", "давай",
  "приходь", "приєднуйся", "поверни", "повертай", "віддай", "хочу, щоб", "хочу щоб", "хотів би", "хотіла б", "хотілося б",
  "було б", "пожалуйста", "можешь", "мог бы", "могла бы", "приходи", "присоединяйся", "верни", "отдай", "хочу, чтобы",
  "хочу чтобы", "хотел бы", "хотела бы", "хотелось бы", "было бы", "запрошу", "запрошуємо", "приглаш",
]);
const INSULT_CYR = ["дурн", "дурен", "дурак", "тупий", "тупой", "тупа", "ідіот", "идиот", "жадібн", "жадн", "погань", "мерзк", "огидн"];
const BLAME_CYR = new RegExp(
  [
    `${B}(?:ти|ты)\\s+(?:завжди|ніколи|всегда|никогда)${E}`,
    `${B}(?:твоя|твоя ж)\\s+(?:провина|вина)${E}`,
    `${B}(?:ти|ты)\\s+(?:винн|винуват|виноват)`,
    `${B}(?:ти|ты)\\s+(?:\\p{L}+\\s+)?(?:${INSULT_CYR.join("|")})`,
    `${B}(?:${INSULT_CYR.join("|")})\\p{L}*\\s+(?:дракон|ящір|ящер|звір|зверь)`,
    `${B}(?:ненавиджу|ненавижу)${E}`,
  ].join("|"),
  "u",
);

function norm(s: string): string {
  return s.toLowerCase().replace(/[’`‘]/g, "'").replace(/\s+/g, " ").trim();
}

interface Hit {
  word: string;
  at: number;
  end: number;
}

/** Earliest feeling word in the letter. */
function findFeeling(t: string): Hit | null {
  let best: Hit | null = null;
  for (const f of FEELINGS) {
    const m = new RegExp(String.raw`\b${f.replace(/ /g, String.raw`\s+`)}\b`).exec(t);
    if (m && (!best || m.index < best.at)) best = { word: f, at: m.index, end: m.index + m[0].length };
  }
  const c = FEELINGS_CYR.exec(t);
  if (c && (!best || c.index < best.at)) {
    // "почуваюся сумно" / "чувствую себя одиноко": report the word after the verb when there is one
    const after = /^\s+(\p{L}+)/u.exec(t.slice(c.index + c[0].length));
    const verb = /^(почуваю|відчуваю|чувствую)/u.test(c[0]);
    const word = verb && after ? after[1] : c[0];
    best = { word, at: c.index, end: c.index + c[0].length + (verb && after ? after[0].length : 0) };
  }
  const s = SOFT_RE.exec(t);
  if (s) {
    const end = s.index + s[0].length;
    if (!best || end - s[1].length < best.at) best = { word: s[1], at: end - s[1].length, end };
  }
  return best;
}

/** Split into clauses on punctuation, line breaks and "and"/"but". */
function clauses(t: string): string[] {
  return t
    .split(/[.!?;:,\n()—–]+|\s-\s|\s+(?:and|but|і|й|та|але|и|а|но)\s+/u)
    .map((c) => c.trim())
    .filter(Boolean);
}

function givesReason(t: string, feel: Hit | null): boolean {
  if (REASON.test(t) || REASON_CYR.test(t)) return true;
  if (feel) {
    // what follows the feeling word in its own clause, up to any request
    const rest = t.slice(feel.end).split(/[.!?;\n]/)[0];
    const req = REQUEST.exec(rest) ?? REQUEST_CYR.exec(rest);
    const tail = req ? rest.slice(0, req.index) : rest;
    if (FEELING_LINK.test(tail) && wordCount(tail) >= 2) return true;
    if (wordCount(tail.replace(/^[\s,]+/, "")) >= 3 && !/^\s*,/.test(tail)) return true;
  }
  // a separate clause that describes what happened (not the feeling, not the wish, not a greeting)
  return clauses(t).some((c) => {
    if (wordCount(c) < 3 || GREETING.test(c) || REQUEST.test(c) || REQUEST_CYR.test(c)) return false;
    const f = findFeeling(c);
    if (!f) return true;
    return wordCount(c.slice(0, f.at)) + wordCount(c.slice(f.end)) >= 5;
  });
}

export function classifyOffline(message: string): RavenClass {
  const t = norm(message);
  const feel = FIRST_PERSON.test(t) || FIRST_PERSON_CYR.test(t) ? findFeeling(t) : null;
  return {
    feeling: (feel?.word ?? "").slice(0, 40),
    names_feeling: !!feel,
    gives_reason: givesReason(t, feel),
    makes_request: REQUEST.test(t) || REQUEST_CYR.test(t),
    blames: BLAME.test(t) || BLAME_CYR.test(t),
  };
}

/** The exact words that sounded like blame (for gentle feedback), or null. */
export function blamePhrase(message: string): string | null {
  const t = norm(message);
  const m = BLAME.exec(t) ?? BLAME_CYR.exec(t);
  return m ? m[0].trim() : null;
}

/**
 * Is an AI (Claude) reading believable for this text? Used by the client (before trusting it) and by
 * validate.ts (so a hand-made "via: ai" report cannot claim a clear letter that isn't one).
 * Lenient: the AI must say "clear", the feeling it names must actually appear in the letter (any language —
 * the route asks for the writer's own word), the letter must not contain an obvious offline blame phrase,
 * and it must be a real letter (≥ 8 words).
 */
export function aiConsistent(message: string, c: unknown): boolean {
  if (!isValidClass(c) || !isClear(c)) return false;
  const t = norm(message);
  if (wordCount(t) < 8 || BLAME.test(t) || BLAME_CYR.test(t)) return false;
  const fw = norm(c.feeling).split(/[^\p{L}]+/u).filter((w) => w.length >= 3);
  return fw.some((w) => t.includes(w.slice(0, Math.max(3, Math.ceil(w.length * 0.6)))));
}

export interface LetterPart {
  key: "names_feeling" | "gives_reason" | "makes_request" | "no_blame";
  icon: string;
  label: string;
  ok: boolean;
  /** warm one-liner: what is already there, or a gentle suggestion */
  note: string;
}

/** Warm, specific feedback: which parts are already in the letter, and a gentle idea for the missing ones. */
export function letterFeedback(message: string, c: RavenClass): LetterPart[] {
  const bl = c.blames ? blamePhrase(message) : null;
  return [
    {
      key: "names_feeling",
      icon: "❤️",
      label: "how you feel",
      ok: c.names_feeling,
      note: c.names_feeling
        ? `You named it${c.feeling ? `: “${c.feeling}”` : ""}. That's the brave part.`
        : "Maybe add how this leaves YOU feeling — e.g. “I'm a bit sad…”, “I feel left out…”, “I was worried…”.",
    },
    {
      key: "gives_reason",
      icon: "🏺",
      label: "why",
      ok: c.gives_reason,
      note: c.gives_reason
        ? "You said what's behind it — now the dragon understands."
        : "Perhaps one line on what happened — “…because the buffet vanished before our party”.",
    },
    {
      key: "makes_request",
      icon: "🌙",
      label: "what you'd like",
      ok: c.makes_request,
      note: c.makes_request
        ? "You said what you'd like — dragons love clear instructions."
        : "You could end with a wish — “Could you bring it back?”, “I'd love it if you joined us.”",
    },
    {
      key: "no_blame",
      icon: "🕊️",
      label: "no blame",
      ok: !c.blames,
      note: !c.blames
        ? "No blame — it can listen instead of defending itself."
        : `${bl ? `“${bl}”` : "One phrase"} may sound like an accusation to a hurt dragon. Try describing what happened and how it felt instead.`,
    },
  ];
}

export function isClear(c: RavenClass): boolean {
  return c.names_feeling && c.gives_reason && c.makes_request && !c.blames;
}

const BRIBE = /\b(nutella|bueno|kinder|chocolate|sushi|bribe|pay you|money|gold|coins?)\b/;

/** Deterministic in-character dragon reply. */
export function dragonReply(message: string, c: RavenClass): string {
  const t = norm(message);
  if (isClear(c))
    return `*The dragon reads it twice. Its smoke turns pink.* "…You feel ${c.feeling && !["miss", "missing you"].includes(c.feeling) ? c.feeling : "that"}? Nobody ever TOLD me things like that. I took the buffet because nobody invited me. I'm sorry. Can I come too?"`;
  if (c.blames) return `*The raven comes back singed.* "BLAME?! I hear only an attack, so I attack back." The dragon sulks harder and sits on the éclairs.`;
  if (BRIBE.test(t) && !c.names_feeling)
    return `*The dragon eats the snack attached to the raven. And the raven's hat.* "Delicious. Still sulking. Snacks are not words."`;
  if (!c.names_feeling)
    return `"Facts, facts, facts. But how do YOU feel? I can't read hearts, I'm a lizard." The dragon pretends to nap.`;
  if (!c.gives_reason) return `"You feel ${c.feeling}… WHY? Did I do it? Did the sun do it? Explain, small human." The dragon taps its claws.`;
  return `"I understand you feel ${c.feeling}, and why. But what do you WANT me to do? Dragons need instructions." It looks confused at a churro.`;
}

/** Sanity check for any classification (offline or AI) before it counts. */
export function isValidClass(c: unknown): c is RavenClass {
  if (!c || typeof c !== "object") return false;
  const o = c as Record<string, unknown>;
  return (
    typeof o.feeling === "string" &&
    o.feeling.length <= 40 &&
    typeof o.names_feeling === "boolean" &&
    typeof o.gives_reason === "boolean" &&
    typeof o.makes_request === "boolean" &&
    typeof o.blames === "boolean"
  );
}
