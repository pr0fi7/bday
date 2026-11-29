/**
 * Free-form stakeholder questions → deterministic local intent parsing (no network).
 * This is the offline brain AND the validator's re-check for keyword reveals.
 * Generous on phrasing: lower-cased, accent-stripped, matched against keyword families.
 */
import { FRIENDS } from "@/content/friends";
import { DEALS, DEAL_OF, GROUPS, legalCheck, type Agreement, type GroupId } from "./model";

/** Canonical display name of the player (the council chair). */
export const CHAIR = FRIENDS.maxim.name;

export type Topic =
  | "private"
  | "noise"
  | "hours"
  | "market"
  | "money"
  | "roof"
  | "access"
  | "discount"
  | "film"
  | "pigeon"
  | "origin"
  | "wants"
  | "thanks"
  | "greet";

const PATTERNS: [Topic, RegExp][] = [
  [
    "private",
    /\b(really|actually|honest|honestly|secret|hidden|private|deep down|truly|truth|off the record|between us|underlying|why|how come)\b/,
  ],
  ["noise", /\b(noise|noisy|loud|sound\w*|insulat\w*|quiet|decibel|sleep\w*|windows?|sing\w*|shout\w*|crowds?|drunk\w*)\b/],
  ["hours", /\b(hours?|late|nights?|nightly|midnight|clos\w*|evening\w*|weekends?|weekdays?|weeknights?|(mon|tues|wednes|thurs|fri|satur|sun)days?|01:00|1 ?am|2 ?am|curfew|time\w*)\b/],
  ["market", /\b(market\w*|stalls?|shops?|shopping|customer\w*|sales|footfall|vouchers?|trade|commerce|business\w*|weekly|monthly)\b/],
  ["money", /\b(money|income|revenue|bills?|rent|survive|survival|winter\w*|funding|fund\w*|budget|cost\w*|euro\w*|€|pay\w*|cash|broke|deficit|afford\w*|financ\w*|profit\w*)\b/],
  ["roof", /\b(roof|leak\w*|rain|repair\w*|slate\w*|splash|collapse|patch\w*|storm)\b/],
  ["access", /\b(lift|elevator|access\w*|ramp|wheelchair|stairs|step.?free|mobility|balcony|elderly|mother|mum|mom)\b/],
  ["discount", /\b(discount\w*|tickets?|price\w*|cheap\w*|student nights?|expensive|€4|4 euros?)\b/],
  ["film", /\b(films?|club|program\w*|movie\w*|cinema|curat\w*|screening\w*|fellini|classic\w*|genre\w*)\b/],
  ["pigeon", /\b(pigeon\w*|birds?|candida\w*)\b/],
  ["origin", /\b(ukrain\w*|belgi\w*|kyiv|kiev|maxim|maksym|wrong tram|tram)\b/],
  ["wants", /\b(want|wants|need|needs|demand\w*|goal\w*|wish\w*|expect\w*|position|stance|think|opinion|propos\w*)\b/],
  ["thanks", /\b(thanks|thank|dyakuyu|dankjewel|merci|cheers)\b/],
  ["greet", /\b(hi|hello|hey|privet|pryvit|dag|bonjour|good (morning|evening|afternoon)|salut|how are you)\b/],
];

/**
 * "Interest" questions (Fisher & Ury: positions vs interests). A probe asks WHY / what lies underneath /
 * what they could live with — as opposed to "what do you want?" (which only repeats the public position).
 */
const PROBE =
  /\b(why|how come|really|actually|honest(ly)?|truly|truth|deep down|secret|hidden|off the record|between us|underlying|underneath|real (reason|problem|issue|concern|need|worry|story)|(main|biggest|actual) (reason|problem|issue|concern|worry|fear)|bother\w*|worr\w*|afraid|fears?|concern\w*|matters?|important|keeps? you (up|awake)|what would (it take|make you|satisfy|help|change)|compromis\w*|middle ground|halfway|red ?lines?|bottom ?line|live with|settle|flexib\w*|budge|would you (accept|agree|be|settle|take|support|mind|prefer)|(be|is|are) (it |that |this )?(ok|okay|fine|enough|acceptable)|enough|instead|besides|else|other than|apart from|beyond|struggl\w*|problem|what if|how about|could we|can we|in exchange|trade.?off|help you|go wrong|in the way|hurts?|stops? you|is it (the|about|because)|is that (the|about|because)|explain|reasons?|what for|open to|would you consider|consider|happy with|make you happy|satisf\w*|need from (us|me|the council)|negotiat\w*|deal|win you over|get your (vote|support))\b|\b(would|could|will|does|do|can) .{0,30}\b(work|suffice|do the trick|be acceptable)\b/;

/** Asking WHY (in this group's chat, "why?" means "why that demand?") — one honest why-question is enough. */
const WHY = /\b(why|how come|what for|for what reason|what'?s the reason|the reason)\b/;

/** A genuine "tell me more" after a clue. Meaningless text ("ok", "asdf") does NOT count. */
const FOLLOWUP =
  /\b(go on|tell me( more)?|what is it|what'?s (it|that)|what do you mean|meaning|such as|like what|explain|elaborate|say more|and\?|which|what else|what then|so what|what exactly|then what|what kind)\b/;

/** Topic the clue points at, per group — a follow-up about it reveals. */
const CLUE_TOPICS: Record<GroupId, Topic[]> = {
  residents: ["hours", "noise"],
  students: ["film", "discount", "hours"],
  business: ["market"],
  cinema: ["money", "roof"],
};

/** Asking straight at the hidden need is just as good as asking "why". */
const INSIGHT: Record<GroupId, RegExp> = {
  residents:
    /\b(weeknights?|weekdays?|week days?|work(ing)? (early|in the morning|tomorrow)|get up|wake up|early|morning|bed ?time|go to bed|alarm|which (nights|days|evenings)|weekends? (are |is |would be )?(ok|okay|fine|alright)|only (on )?(the )?weekends?|close (at|by) (10|11|22|23))/,
  students:
    /\b(voice|a say|say in|choose|chose|choosing|pick\w*|programm?e?\w*|curat\w*|select\w*|decide|which films|what films|kind of films|involve\w*|participat\w*|run (the|a) (film|late|show|club)|film club)\b/,
  business:
    /\b(customers?|clients?|footfall|foot traffic|sales|turnover|vouchers?|coupons?|bring (people|customers|visitors|them)|into (the|your) shops?|less often|cost(s)? you|walk\w* in|passers?.?by|after the (film|show|movie)|shops? need|help (your|the) (business|shops?|bakery)|how('?s| is) business|good for (business|the shops))\b/,
  cinema:
    /\b(money|income|revenue|financ\w*|profit\w*|bills|rent|survive|survival|winters?|steady|cash|broke|deficit|afloat|lights on|ticket sales|earn\w*|sustainab\w*|long.?term|business model|wages|salar\w*|get through|through the year|keep (going|open|the doors open)|stay open|doing (ok|okay|well|financially)|how (is|are) (the )?(cinema|business|things))\b/,
};

/** The group's "position" topics: a probe ("why…?") about one of these reveals the interest behind it. */
export const CORE_TOPICS: Record<GroupId, Topic[]> = {
  residents: ["noise", "hours"],
  students: ["discount", "hours", "film"],
  business: ["market"],
  cinema: ["roof", "money"],
};

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectTopics(text: string): Topic[] {
  const t = normalize(text);
  return PATTERNS.filter(([, re]) => re.test(t)).map(([k]) => k);
}

type Lines = Partial<Record<Topic, string>> & { fallback: string; reveal: string; clue: string; nudge: string };

const LINES: Record<GroupId, Lines> = {
  residents: {
    reveal:
      "*lowers the 47-page complaint* Fine. Weekends are OK — half of us ARE the weekend audience. It's Tuesday at 00:30 that kills us. Close at 23:00 on weeknights and I'm yours.",
    clue: "*taps page 19* Between us, Councillor? It's not the films I mind. It's WHICH nights they run late. Ask me about that.",
    wants: "No late screenings. It's on page 3. And page 4. And page 19.",
    noise: "Morricone at full volume through 1936 walls. Page 12, paragraph titled 'Ennio'.",
    hours: "Films until 01:00? Page 3: NO. Page 4: still NO.",
    market: "Monthly market: charming. Weekly market: a siege with croissants.",
    roof: "Last winter a slate landed in my geraniums. Fix it.",
    access: "*softens* My mother is 91. No film since 2009 because of the stairs. A ramp alone won't get her to the balcony.",
    money: "€100,000 of OUR taxes. Spend it on silence.",
    film: "A film club? Lovely. I have opinions about Fellini.",
    pigeon: "That pigeon has lived on my windowsill for six years. NOT a serious candidate.",
    origin: "Ukrainian? Me too, from Poltava! Nobody arrives anywhere by a wrong tram — only by stubborn friends.",
    thanks: "You're welcome. Here's a copy of the complaint. Double-sided.",
    greet: "Good evening. Halyna, residents' committee. I have prepared remarks. Forty-seven pages of them.",
    fallback: "That's not in my 47 pages. You know WHAT I want, Councillor. Ask me WHY.",
    nudge: "*peers over her glasses* Is that a question, Councillor? Ask me about WHICH nights.",
  },
  students: {
    reveal:
      "Off the record? Cheap tickets are nice, but we want a VOICE. Let us pick the late-show films and one cheap night is plenty.",
    clue: "Real talk? The €4 tickets are just our opening bid. What students never get is… ask me about the films themselves.",
    wants: "In the name of structural justice: three €4 nights a week and films till 01:00. Every night.",
    discount: "Three €4 nights a week. It's in the manifesto, between Bourdieu and the pizza budget.",
    film: "Tarkovsky, obviously. Not that anyone has ever asked US what goes on that screen.",
    noise: "We're not noisy, we're *expressive*. Fine — quiet weeknights, if weekends stay late.",
    hours: "Every night till 01:00 is the dream. Write it down.",
    market: "A market? Cheap food before a film is basically our whole diet.",
    roof: "Fix the roof. Row F is where the couples sit; they deserve dignity.",
    access: "Accessibility isn't a favour, it's the baseline. Lift, not just a ramp.",
    money: "€100k! In student currency that's 40,000 instant noodles.",
    pigeon: "The pigeon's manifesto is populist, but its grassroots organising is impressive.",
    origin: "You came to Belgium by a wrong tram? Bourdieu would call that habitus. I'd call it a good friend.",
    thanks: "Solidarity! ✊",
    greet: "Hey! Taras, student union. Is this being minuted? For the archive. And Instagram.",
    fallback: "Interesting, comrade. But you only asked about our slogans. Ask WHY we chant them.",
    nudge: "Comrade, that's not a question, that's a vibe. Ask me about the films themselves.",
  },
  business: {
    reveal:
      "Between us bakers: a weekly market costs US money too. We just need film-goers walking into the shops instead of straight home. Put a voucher on the ticket stub and monthly is plenty.",
    clue: "*wipes flour off his hands* The real story is the market — and who walks into my shop after a film. Ask me about that.",
    wants: "The chamber demands a market EVERY week. Non-negotiable. Probably.",
    market: "EVERY week. Stalls, flags, an accordion. The chamber has voted. Twice.",
    noise: "Noise? My mixer is louder than any film student.",
    hours: "Late shows are good for business. Weekends mostly — on weeknights my customers sleep.",
    roof: "Nobody buys a pastry in a building where it rains indoors.",
    access: "My mother-in-law uses a walker. Lift is fine by me — it's the law anyway.",
    discount: "Students buy one coffee and stay four hours. But they bring friends.",
    money: "Money? Don't ask a baker about money before the dough has risen.",
    film: "Films are fine. Films with customers afterwards are better.",
    pigeon: "That pigeon has eaten more of my stock than any customer.",
    origin: "Belgium by wrong tram? I came for the bread and stayed for the paperwork.",
    thanks: "Take a croissant. Yesterday's. Still excellent.",
    greet: "Dag! Dirk, bakery and chamber of commerce. Be quick, the dough is rising.",
    fallback: "Hm. You heard our slogan. Ask me WHY a baker wants it.",
    nudge: "*kneads dough, waiting* Hm? Ask me who walks into my shop after a film.",
  },
  cinema: {
    reveal:
      "*polishes a reel* The truth, darling? Beyond the roof we need STEADY income — the winters kill us. If the market stalls on our square paid us a little pitch fee, I'd sleep again.",
    clue: "*glances at the empty ticket till* The roof is the headline, darling. What keeps me awake is something else. Ask me how we get through the year.",
    wants: "A FULL roof repair. A patch is a funeral with extra steps.",
    noise: "The 1936 walls are thicker than most arguments in this council.",
    hours: "Late shows keep cinemas alive. My projectionists sleep on weekdays, though.",
    market: "A market brings people. A weekly one brings fried fish smell into the foyer.",
    roof: "Pigeons and despair. Full repair, or I chain myself to the projector.",
    access: "Mrs Halyna's mother was one of our best regulars. Put the lift in.",
    discount: "Student nights fill seats. Feet off the velvet, though.",
    film: "Students choosing films? *sighs* Fine, if they learn to thread a projector.",
    pigeon: "The pigeon lives in my roof rent-free. That is the problem with this town.",
    origin: "Every great story starts with the wrong tram and the right friend, darling.",
    thanks: "Merci, darling. Now go and save my cinema.",
    greet: "Bonsoir. Olena, projectionist since 1979. Mind the bucket — the roof.",
    fallback: "*adjusts glasses* Everyone asks what I want, darling. Nobody asks why.",
    nudge: "*raises an eyebrow* Darling, ask properly. Ask me how we get through the year.",
  },
};

export interface Reply {
  text: string;
  reveals?: GroupId;
  /** the reply was a "tell" pointing at the hidden topic: a follow-up on that topic now reveals */
  primes?: boolean;
  topics: Topic[];
}

/**
 * Answer a free-form question.
 * - asking straight at the hidden need, or a probe ("why…", "honestly…", "would X be enough?") about the
 *   group's own position topic → reveal;
 * - a probe without the topic → a clue that "primes" the group: the next on-topic/probing follow-up reveals;
 * - plain questions ("what do you want?") → the loud public position.
 * `alreadyRevealed` only changes flavour text (no re-reveal spam).
 */
export function ask(group: GroupId, text: string, alreadyRevealed: boolean, primed = false): Reply {
  const t = normalize(text);
  const topics = detectTopics(text);
  const lines = LINES[group];
  const probe = PROBE.test(t);
  const core = topics.find((x) => CORE_TOPICS[group].includes(x));
  const insight = INSIGHT[group].test(t);
  const smallTalkOnly = topics.length > 0 && topics.every((x) => x === "greet" || x === "thanks");
  const offTopic = topics.some((x) => !["greet", "thanks", "wants", "private"].includes(x) && !CORE_TOPICS[group].includes(x));
  const why = WHY.test(t) && (!!core || !offTopic);
  const words = t.split(/\s+/).filter((w) => /[a-z0-9\u0400-\u04ff]{2,}/.test(w)).length;
  // after a clue, a genuine follow-up ("which nights?", "go on…", "what is it?", or anything about the clue's topic)
  // opens them up — but meaningless filler ("ok", "asdf") does not.
  const followUp =
    primed && !smallTalkOnly && (probe || FOLLOWUP.test(t) || topics.some((x) => CLUE_TOPICS[group].includes(x)) || (words >= 3 && /\?/.test(t)));
  const unlocks = insight || why || (probe && !!core) || followUp;
  if (unlocks) {
    if (alreadyRevealed) {
      const specific = core ? lines[core] : undefined;
      return { text: `${specific ?? "As I said:"} Put "${DEALS[DEAL_OF[group]].name}" on the table and you have my vote.`, topics };
    }
    return { text: lines.reveal, reveals: group, topics };
  }
  if (probe && !alreadyRevealed) return { text: lines.clue, primes: true, topics };
  if (primed && !alreadyRevealed && topics.length === 0)
    return { text: lines.nudge, primes: true, topics };
  if (topics.length === 0) return { text: lines.fallback, topics };
  const order = topics.filter((x) => !["greet", "thanks", "wants", "private"].includes(x));
  const pick = order.find((x) => lines[x]) ?? topics.find((x) => lines[x]);
  return { text: (pick && lines[pick]) || lines.fallback, topics };
}

export function openingLine(group: GroupId): string {
  return LINES[group].greet ?? `${GROUPS[group].rep} is listening.`;
}

/** Warm-up chips: one plain position question, one open probe (earns a clue, never a reveal by itself). */
export const SUGGESTED_QUESTIONS: Record<GroupId, string[]> = {
  residents: ["What do you want?", "What bothers you most?"],
  students: ["What are your demands?", "What matters most to you?"],
  business: ["What's your position?", "Can we find a compromise?"],
  cinema: ["What do you want?", "What keeps you up at night?"],
};

/* ───────────── structured evidence of how a hidden need was uncovered ───────────── */

export interface Reveal {
  group: GroupId;
  /** the player's question that uncovered the need */
  question: string;
  /** the earlier probing question that got a clue (two-step reveals) */
  primer?: string;
  /** "words" = deterministic keyword match; "ai" = server-side LLM classification */
  via: "words" | "ai";
}

/**
 * Plausibility re-check used by validate.ts. Keyword reveals are re-run deterministically;
 * AI-classified reveals must at least be a real question (≥ 3 words, sane length).
 */
export function revealPlausible(r: unknown): r is Reveal {
  if (!r || typeof r !== "object") return false;
  const x = r as Partial<Reveal>;
  if (typeof x.group !== "string" || !(x.group in GROUPS)) return false;
  if (typeof x.question !== "string") return false;
  const q = x.question.trim();
  if (q.length < 3 || q.length > 400) return false;
  if (x.via === "words") {
    const g = x.group as GroupId;
    const primed = typeof x.primer === "string" && x.primer.length <= 400 && ask(g, x.primer, false).primes === true;
    return ask(g, q, false, primed).reveals === g;
  }
  if (x.via === "ai") return q.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= 3;
  return false;
}

/* ───────────── the one "defend your proposal" beat (flavour only, never affects the result) ───────────── */

export function objectionFor(a: Agreement): { speaker: string; text: string; kind: "lift" | "cost" } {
  if (a.policies.access === "lift")
    return { speaker: "Councillor Bureaucrenko", kind: "lift", text: "€25,000 for a LIFT? In 1987 we simply carried people up the stairs. Character-building!" };
  return {
    speaker: "Councillor Bureaucrenko",
    kind: "cost",
    text: `€${legalCheck(a).cost}k for an old cinema, while Kerkstraat has a pothole the size of a sofa?`,
  };
}

/** Flavour-only reaction to the one-line defence. Never affects the result. */
export function reactTo(defense: string, kind: "lift" | "cost"): string {
  const t = normalize(defense);
  if (!t) return `${CHAIR} just stares at him. Bureaucrenko sits down, deeply unnerved. Silence: 1, Bureaucrenko: 0.`;
  const strong =
    kind === "lift"
      ? /(law|legal|§|7|code|rule|right|access|wheelchair|everyone|every|mother|mum|stairs|balcony|equal|dignity|people|human)/
      : /(budget|earmark|culture|heritage|separate|pothole|line|shops|business|town|people|community|everyone)/;
  if (strong.test(t)) return "BANG! The chair's gavel: “Sustained.” The gallery applauds; Bureaucrenko pretends to check his phone.";
  return "“Hm. Eloquent-ish,” mutters Bureaucrenko, and sits down to sulk.";
}
