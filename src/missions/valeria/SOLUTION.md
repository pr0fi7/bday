# Valeriia — "The Witcheress of the Nile" (ORGANIZER ONLY)

Goal on screen: **Win back the dessert buffet from the sulky sand-dragon** (Grand Rotana, Sharm el-Sheikh).
Three short contracts, design estimate ~4–6 min total (tennis ~1–1.5, kitchen ~1–1.5, card ~0.3, letter ~1–2).
Design estimate, automation-verified, NOT human-tested.

## I. Duel on the court (tennis, ~1–1.5 min)
- Short game: **first to 3 points**. At 2–2 the umpire calls "Deciding point" (sudden death — no deuce loop).
- Tap one of three big lanes **while the swing needle is in the green zone** (25–75 on the warm-up point, then 30–70;
  the needle sweeps once every 1.1 s, full cycle 2.2 s). Outside green → ball OUT (dragon's point).
- Point 1 is a warm-up (tail calm). From point 2 the dragon's **tail** shows where it LEAPS when you swing — all the
  way to that side (calm tail = it stays put).
  - Hit the lane it lands in → SMASH (dragon's point).
  - Hit one lane away from where it lands (it lands in the centre and you hit a side, or it lands on a side and you hit
    the centre) → it just reaches it: a lob comes back and it is stuck in the lane you hit → shoot again.
  - Hit two lanes away → WINNER (your point).
  - A rally never lasts more than 4 shots: on the 4th lob the dragon flops into the pool (your point).
- Rule of thumb: landing left → hit right; landing right → hit left; landing centre → hit a side (lob), then read again.
  The "aha": a dragon on the left wagging ➡ lands RIGHT, so you hit LEFT — right where it stands.
- Hints: after hint 2 a 👻 ghost dragon marks the landing lane (hint 2's text announces it).
- Lose the game → "Rematch" (new deterministic dragon pattern).
- Simulated (4,000 games): reading the tail wins 100% with perfect timing, ~99% with 90% of taps in the green,
  ~92% with 80%; ignoring the tail ~42%; random lanes ~29%.

## II. Kitchen alchemy (~1–1.5 min)
The dish shows five labelled slots (I foundation … V crown, bottom → top) — one ingredient per riddle.
Layer: **Butter pastry → Apples, Cinnamon, Sugar (middle in any order) → Pastry lattice**.
Oven **170–200 °C** (riddle: "half-turn" = 180) and **35–55 min** (three quarters of an hour = 45).
Oven starts at 160 °C / 30 min (so: + twice, + three times).
Decoys: salt ("white sand — never from the sea"), onion, wasabi. A failed bake shows a funny verdict **plus a gentle
💡 tip naming the fix**; the dish and oven are kept (↩ undo / empty to change layers).

## Bridge card (between II and III)
A warm, sincere card signed by the birthday person (text in `bridge.ts` → `BRIDGE`, editable; the stage III goal line
is `RAVEN_GOAL` in the same file). The "you've tried snacks" aside only shows if the snack button was used.
Press **Write to the dragon ✒️** (`bridge-continue`).

## III. Send a raven (~1–2 min)
Write a clear message: **a named feeling + why + what you'd like, no blame**. Example:
> I feel sad because the dessert buffet vanished right before our party. I'd like you to bring it back and join us.

After each letter a feedback panel lists the four parts: ✓ with what the raven noticed (e.g. "You named it: “sad”"),
or "…" with a gentle example for the missing part; blame shows the exact phrase that sounded like an accusation.
The draft is kept, so the player edits and re-sends.

Offline checker (≥ 6 words, generous): a feeling word with first person (I/me/we…; also "I feel bad/down/not okay",
"left out", "unheard", "alone"…), a reason (because/since/when, "sad THAT/ABOUT/TO SEE…", or any separate sentence
describing what happened), a request (I'd like / could you / can u / please / pls / let's / bring it back / join us /
you're welcome to…), and no blame ("you always", "you never <verb>", "your fault", "you ruined", insults at the dragon).
"I feel stupid" is not blame. A small **Ukrainian/Russian** lexicon (сумно, грустно, самотньо, бо, потому что,
будь ласка, пожалуйста, ти завжди…) is understood offline too.

Optional Claude (`/api/valeria/raven`, only with ANTHROPIC_API_KEY): fills the same schema and writes the dragon's reply.
It can only ADD acceptances, and only when `aiConsistent()` agrees: the AI says clear, the feeling word it names is
copied from the letter and really appears in it, no obvious blame phrase, ≥ 8 words. `validate.ts` never trusts the
submitted reading: it re-runs the offline checker and accepts a "via: ai" letter only if `aiConsistent()` passes.

Snack bribes (header button, or mentioning Nutella/Bueno) never work — comic relief only (75-line pool in `snacks.ts`;
optional Claude line via `/api/valeria/snack`, never in e2e).

Then press **Claim the dessert buffet**.

## Remaining limitations
- The offline checker is keyword/regex-based; unusual feeling words outside its list (or other languages) need the
  optional Claude route. It can also be satisfied by formulaic text — by design, it's a party game.
- The tennis needle has no slow/accessibility mode (e2e freezes it in the green).
- One kitchen snack line mentions 180 °C (harmless hint).
