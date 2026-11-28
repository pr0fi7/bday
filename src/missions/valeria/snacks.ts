/**
 * Snack-bribe side gag. One joke, many variations: the dragon is tempted, offended or philosophical —
 * it always eats the snack, and it never works. Only feelings (clear words) work.
 * Pure data + logic (no React) so it is unit-testable and the API route can share the similarity guard.
 */

export type SnackStage = "tennis" | "kitchen" | "bridge" | "raven" | "done";

export interface SnackLine {
  /** the snack offered (also sent to Claude so its new line is about the same snack) */
  snack: string;
  text: string;
  /** only used during this stage; omitted = fits anywhere */
  stage?: SnackStage;
}

const L = (snack: string, text: string, stage?: SnackStage): SnackLine => ({ snack, text, stage });

export const SNACK_POOL: SnackLine[] = [
  // ——— generic: tempted ———
  L("Nutella & Go", "The dragon snatches the Nutella & Go, dips every stick at once, and keeps sulking."),
  L("Kinder Bueno", "Kinder Bueno: gone in one crunch. The dragon burps a tiny flame. Mood: still sulking."),
  L("Kinder Bueno", "It eats the snack AND the wrapper. Bribery is clearly not the way."),
  L("Nutella & Go", "The dragon licks the Nutella tub clean with a tongue the length of a tennis racket. \"Mm. No.\""),
  L("Kinder Bueno White", "Kinder Bueno White. The dragon's pupils go huge for one second. Then: \"I will not be bought with hazelnut.\""),
  L("Kinder Surprise", "The dragon opens the Kinder Surprise. The toy inside is a tiny knight. The dragon is now more offended."),
  L("Ferrero Rocher", "A Ferrero Rocher in gold foil. The dragon adds the foil to its hoard and the sulk to its schedule."),
  L("Toblerone", "The dragon eats a Toblerone sideways, like corn. \"Triangles. Cute. Still not talking to you.\""),
  L("Snickers", "\"You're not you when you're hungry,\" says the wrapper. \"I am EXACTLY me,\" says the dragon, and eats it."),
  L("KitKat", "The dragon takes a break. Has a KitKat. Resumes sulking at full power."),
  L("Twix", "It eats the left Twix. It eats the right Twix. It remains on the dessert buffet."),
  L("Haribo bears", "The dragon lines up the Haribo bears like a tiny army, eats them in order of rank, and keeps the buffet."),
  L("Oreo", "The dragon twists the Oreo, licks the cream, and stares at you over the biscuit. Message received: no."),
  L("M&M's", "The dragon sorts the M&M's by colour for twenty minutes. Emotional progress: zero colours."),
  L("Pringles", "The dragon gets its claw stuck in the Pringles tube and blames the tube. Classic."),
  L("Bounty", "Bounty. The dragon chews slowly. \"Coconut. The taste of a holiday I wasn't invited to.\""),
  L("Kinder Country", "The dragon crunches a Kinder Country so loudly that the lifeguard blows his whistle. Still sulking."),
  L("Nutella & Go", "The dragon uses the breadsticks as chopsticks to eat the Nutella. Impressive. Unmoved."),
  // ——— generic: offended ———
  L("Kinder Bueno", "\"A Bueno? For ME? Do I look like someone whose feelings cost one euro twenty?\" (It eats it anyway.)"),
  L("Nutella & Go", "The dragon looks at the Nutella & Go, then at you. \"Is this an apology or a transaction?\" Crunch."),
  L("Snickers", "\"Bribery,\" the dragon hisses, unwrapping the Snickers with suspicious care. \"Noted. Filed. Eaten.\""),
  L("Ferrero Rocher", "\"Ferrero Rocher. The ambassador's spoiling me.\" A long pause. \"The ambassador is still not invited to the buffet.\""),
  L("Haribo bears", "The dragon eats every Haribo bear except the green ones, which it returns to you as a statement."),
  L("Kinder Joy", "The dragon reads the Kinder Joy label. \"JOY. You think joy comes in a plastic egg?\" Eats the egg too."),
  L("Twix", "\"Two bars,\" the dragon notes. \"One for me, one for the guilt you clearly feel.\" Both disappear."),
  L("Oreo", "The dragon dunks the Oreo in the hotel pool. \"This is what you did to my heart.\""),
  L("Toblerone", "The dragon uses the Toblerone to draw a graph titled 'times I was invited'. It is a flat line."),
  L("KitKat", "The dragon snaps the KitKat with a sound like a breaking promise. Sulk level: unchanged."),
  L("Pringles", "\"Once you pop, you can't stop,\" reads the tube. \"Once you leave me out, I can't stop either,\" says the dragon."),
  L("Bounty", "The dragon flicks the Bounty back. \"Nobody likes Bounty. Nobody likes ME. Coincidence?\""),
  // ——— generic: philosophical ———
  L("Kinder Bueno", "The dragon eats the Bueno and stares into the sea. \"Sweetness fades. Being left out lingers.\""),
  L("Nutella & Go", "\"You can dip a stick in chocolate,\" the dragon says gravely, \"but you cannot dip a feeling.\""),
  L("Ferrero Rocher", "The dragon holds the Ferrero up to the sun. \"Golden outside, hollow inside. Like a party without me.\""),
  L("M&M's", "\"Melts in your mouth, not in your hand,\" the dragon recites. \"My heart is the opposite. Think about that.\""),
  L("Kinder Surprise", "\"Every egg holds a surprise,\" the dragon whispers. \"Mine is that I am still sad.\""),
  L("Snickers", "The dragon chews thoughtfully. \"Peanuts. Caramel. Nougat. Everything except an explanation.\""),
  L("Toblerone", "\"Every peak of this Toblerone,\" the dragon sighs, \"is a party I heard about afterwards.\""),
  L("Haribo bears", "The dragon holds one gummy bear up. \"He, too, was never asked what he wanted.\" It eats him gently."),
  L("dates", "A bowl of fresh Egyptian dates. The dragon eats them all. \"Ancient fruit. Ancient grudge. Thank you.\""),
  L("baklava", "Hotel baklava, forty layers. The dragon eats all forty. \"My resentment has forty-one.\""),
  L("mango juice", "The dragon sips the mango juice through a straw. \"Refreshing. But I still wish someone had simply asked me.\""),
  L("Kinder Bueno", "The dragon unwraps the Bueno very slowly. \"Bribes are just feelings that were too shy to speak.\""),
  L("KitKat", "\"Have a break,\" says the dragon, reading the wrapper. \"I had one. It lasted the whole summer. Alone.\""),
  L("Oreo", "\"Two dark sides holding one soft middle,\" says the dragon, eyeing the Oreo. \"I relate.\""),
  L("Nutella & Go", "The dragon finishes the Nutella and looks into the empty tub like a wishing well. Nothing comes back."),
  L("sushi", "Sushi from the hotel restaurant. The dragon eats it with great dignity. \"Raw fish. Raw feelings. Still raw.\""),
  L("Kinder Bueno White", "\"White chocolate isn't even chocolate,\" the dragon says, and eats it. \"Much like this isn't even an apology.\""),
  L("Twix", "The dragon eats only the left Twix and leaves the right one for you. Weirdly, this feels personal."),
  // ——— tennis ———
  L("Kinder Bueno", "The dragon eats the Bueno between serves and then smashes the ball 3 metres to the left of reality.", "tennis"),
  L("Nutella & Go", "The dragon tucks the Nutella breadsticks behind its ear like a pencil. Then wags its tail very obviously.", "tennis"),
  L("Snickers", "Mid-rally, the dragon catches the Snickers in its mouth. Still returns the ball. Show-off.", "tennis"),
  L("energy bar", "The dragon eats the energy bar. Now it is a sulky dragon with MORE energy. Great plan.", "tennis"),
  L("Haribo bears", "The dragon lines the Haribo bears up on the net as spectators. They all boo you.", "tennis"),
  L("banana", "A tennis-player banana! The dragon eats it, peel and all, and says \"Love–forty\" with zero love.", "tennis"),
  // ——— kitchen ———
  L("Kinder Bueno", "The dragon drops the Bueno into your pie dish. \"Secret ingredient.\" It is not. Please don't.", "kitchen"),
  L("Nutella & Go", "The dragon offers to swap the Nutella for your apples. The scroll clearly says APPLES.", "kitchen"),
  L("Oreo", "The dragon crumbles an Oreo over the oven \"for the aroma\". The oven sighs.", "kitchen"),
  L("Ferrero Rocher", "The dragon tries to bake the Ferrero Rocher at 180 °C. It now has a puddle and an opinion.", "kitchen"),
  L("cinnamon roll", "The dragon eats a cinnamon roll from the hotel bakery and inspects your cinnamon with professional jealousy.", "kitchen"),
  L("KitKat", "The dragon builds a tiny lattice out of KitKat fingers. It's honestly better than yours. Still sulking.", "kitchen"),
  // ——— bridge (the warm card) ———
  L("Kinder Bueno", "The dragon eats the Bueno quietly while you read. It is listening, though. It pretends not to be.", "bridge"),
  L("Nutella & Go", "The dragon peeks over your shoulder at the card, crunching softly. \"…Clear and kind, huh.\"", "bridge"),
  // ——— raven ———
  L("Kinder Bueno", "You tie a Kinder Bueno to the raven. The dragon eats the Bueno. The raven escapes. Letter: unread.", "raven"),
  L("Nutella & Go", "The dragon eats the Nutella and taps the parchment with one claw. Words. It wants WORDS.", "raven"),
  L("Snickers", "\"I don't need a Snickers,\" the dragon writes back. \"I need to know how you feel.\" Then it eats the Snickers.", "raven"),
  L("Toblerone", "The dragon uses the Toblerone as a paperweight on your unwritten letter. Hint taken?", "raven"),
  L("Haribo bears", "The raven delivers the Haribo bears and comes back with a note: \"Cute. Now say the actual thing.\"", "raven"),
  L("Kinder Surprise", "The dragon opens the Kinder Surprise. The surprise is a tiny pen. Coincidence? The dragon thinks not.", "raven"),
  L("dates", "The dragon eats the dates and points at the parchment: how you FEEL, WHY, and what you'd LIKE. Then burps.", "raven"),
  // ——— done ———
  L("Kinder Bueno", "Now that you've talked, the dragon shares its Bueno with you. Half each. Feelings: 1, bribes: 0.", "done"),
  L("Nutella & Go", "The dragon dips one stick and hands it to you. \"This one isn't a bribe. It's a thank-you.\"", "done"),
  L("Ferrero Rocher", "The dragon unwraps the Ferrero and offers it to you first. Turns out it just wanted to be asked.", "done"),
  L("Haribo bears", "The dragon hands out Haribo bears to every guest at the pool. It has learned sharing. You taught it words.", "done"),
  L("Toblerone", "The dragon breaks the Toblerone into equal peaks for everyone. \"Snacks are for friends, not for deals.\"", "done"),
  L("Snickers", "The dragon eats the Snickers and grins. \"Didn't need it. You already said the important part.\"", "done"),
];

/** Persisted state of the no-repeat shuffle. */
export interface SnackDeck {
  seed: number;
  /** pool indexes already served in the current cycle */
  used: number[];
  /** last few lines shown (offline or AI), sent to Claude to avoid repeats */
  recent: string[];
}

export function newDeck(seed = Math.floor(Math.random() * 2 ** 31)): SnackDeck {
  return { seed, used: [], recent: [] };
}

/** Deterministic shuffle order of the whole pool for a seed (mulberry32 + Fisher–Yates). */
export function deckOrder(seed: number, n = SNACK_POOL.length): number[] {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const o = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [o[i], o[j]] = [o[j], o[i]];
  }
  return o;
}

/** After the letter the dragon is friendly, so only the "done" lines make sense there. */
const fits = (l: SnackLine, stage: SnackStage) => (stage === "done" ? l.stage === "done" : !l.stage || l.stage === stage);

/**
 * Next unused line in shuffle order that fits the stage. Lines only recycle once every line that fits
 * the current stage has been served.
 */
export function drawSnack(deck: SnackDeck, stage: SnackStage): { line: SnackLine; deck: SnackDeck } {
  const order = deckOrder(deck.seed);
  let used = new Set(deck.used);
  let pick = order.find((i) => !used.has(i) && fits(SNACK_POOL[i], stage));
  if (pick === undefined) {
    // every line for this stage has been served: recycle just those, keep the rest of the cycle intact
    used = new Set(deck.used.filter((i) => !fits(SNACK_POOL[i], stage)));
    pick = order.find((i) => fits(SNACK_POOL[i], stage))!;
  }
  const line = SNACK_POOL[pick];
  return { line, deck: { seed: deck.seed, used: [...used, pick], recent: remember(deck.recent, line.text) } };
}

export function remember(recent: string[], text: string): string[] {
  return [...recent, text].slice(-5);
}

const words = (s: string) => new Set(s.toLowerCase().match(/[a-z']+/g)?.filter((w) => w.length > 2) ?? []);

/** Word-set Jaccard similarity, 0..1. */
export function similarity(a: string, b: string): number {
  const A = words(a);
  const B = words(b);
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

export const MAX_SNACK_LEN = 200;

/** Guard for an AI-written line: short, one line, not a near-repeat, and never claims the bribe worked. */
export function acceptAiLine(text: unknown, recent: string[]): string | null {
  if (typeof text !== "string") return null;
  const t = text.replace(/\s+/g, " ").replace(/^["'“]+|["'”]+$/g, "").trim();
  if (t.length < 25 || t.length > MAX_SNACK_LEN) return null;
  if (/\b(forgive|returns? the buffet|gives? (you )?the buffet back|calms? down|stops? sulking|you win)\b/i.test(t)) return null;
  if (recent.some((r) => similarity(r, t) > 0.5)) return null;
  return t;
}
