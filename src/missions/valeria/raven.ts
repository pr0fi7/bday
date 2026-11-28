/**
 * Stage 3 — "send a raven". The dragon only calms down when it receives a CLEAR message:
 *   1. names a feeling ("I feel …"),
 *   2. says why ("… because …"),
 *   3. says what you'd like ("I'd like …", "could you …"),
 *   and does not throw blame ("you always…", insults).
 * This file holds the deterministic offline classifier + dragon replies. An optional server-side Claude
 * classification (src/app/api/valeria/raven) fills the SAME schema; validate.ts checks the schema, never the LLM.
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
  "lost", "miss", "missing you",
];
/** Softer words that only count right after "I feel / I'm / it makes me" (+ optional "so", "a bit"…). */
const SOFT_FEELINGS = ["bad", "down", "low", "blue", "awful", "terrible", "horrible", "rotten", "silly", "stupid", "weird", "empty", "small", "unwanted", "unloved"];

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
    String.raw`\byou\s+never\b(?!\s+(?:got|get|were|was|had|received|been|even\s+got))`,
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
    .split(/[.!?;:,\n()—–]+|\s-\s|\s+(?:and|but)\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

function givesReason(t: string, feel: Hit | null): boolean {
  if (REASON.test(t)) return true;
  if (feel) {
    // what follows the feeling word in its own clause, up to any request
    const rest = t.slice(feel.end).split(/[.!?;\n]/)[0];
    const req = REQUEST.exec(rest);
    const tail = req ? rest.slice(0, req.index) : rest;
    if (FEELING_LINK.test(tail) && wordCount(tail) >= 2) return true;
    if (wordCount(tail.replace(/^[\s,]+/, "")) >= 3 && !/^\s*,/.test(tail)) return true;
  }
  // a separate clause that describes what happened (not the feeling, not the wish, not a greeting)
  return clauses(t).some((c) => {
    if (wordCount(c) < 3 || GREETING.test(c) || REQUEST.test(c)) return false;
    const f = findFeeling(c);
    if (!f) return true;
    return wordCount(c.slice(0, f.at)) + wordCount(c.slice(f.end)) >= 5;
  });
}

export function classifyOffline(message: string): RavenClass {
  const t = norm(message);
  const feel = FIRST_PERSON.test(t) ? findFeeling(t) : null;
  return {
    feeling: feel?.word ?? "",
    names_feeling: !!feel,
    gives_reason: givesReason(t, feel),
    makes_request: REQUEST.test(t),
    blames: BLAME.test(t),
  };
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
