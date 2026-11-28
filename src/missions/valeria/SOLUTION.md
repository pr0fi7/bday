# Valeria — "The Witcheress of the Nile" (ORGANIZER ONLY)

Goal on screen: **Win back the dessert buffet from the sulky sand-dragon** (Grand Rotana, Sharm el-Sheikh).
Three short contracts, ~6–8 min total.

## I. Duel on the court (tennis, ~2–3 min)
- Tap one of three lanes on the dragon's side **while the swing needle is in the green zone**
  (30–70 for the 2 warm-up points, then 34–66). Needle outside green → ball OUT (dragon's point).
- The dragon stands in a lane; its **tail** shows where it LEAPS when you swing — all the way to that side
  (calm tail = it stays put).
  - Hit the lane it lands in → SMASH (dragon's point).
  - Hit one lane away (only when it lands in the centre) → it returns a lob and is stranded in the lane you hit → shoot again.
  - Hit two lanes away → WINNER (your point).
- Rule of thumb: landing lane left → hit right; right → hit left; centre → hit a side (lob), then the other side.
  The "aha": a dragon on the left wagging ➡ lands RIGHT, so you hit LEFT — right where it stands.
- First two points of each game the tail is calm (warm-up). Real scoring 15–30–40, deuce, advantage.
  Lose the game → "Rematch" (new dragon pattern). Hint 3 shows a ghost dragon where it will land.
  Simulated: correct reading wins ~99% with 85% timing; ignoring the tail ~36%; random ~16%.

## II. Kitchen alchemy (~1–2 min)
Layer bottom → top: **Butter pastry → Apples, Cinnamon, Sugar (any order) → Pastry lattice**.
Oven **170–200 °C** (riddle: "half-turn" = 180) and **35–55 min** (three quarters of an hour = 45).
Decoys: salt ("white sand — never from the sea"), onion, wasabi. Every failure has a funny verdict and empties the dish.

## Bridge card (between II and III)
A warm, sincere card from the birthday person (text in `bridge.ts` → `BRIDGE`, editable; the stage III goal line is
`RAVEN_GOAL` in the same file): "I value your emotional intelligence…", then why the letter: the dragon isn't evil, it's hurt
(never invited to the buffet); swords and snacks won't work; a clear letter will — feeling, why, wish, no blame.
Press **Write to the dragon ✒️** (`bridge-continue`).

## III. Send a raven (~1–2 min)
Write a clear message: **a named feeling + why + what you'd like, no blame**. Example:
> I feel sad because the dessert buffet vanished right before our party. I'd like you to bring it back and join us.

Offline checker (≥ 6 words): a feeling word with first person (I/me/we…; also "I feel bad/down"), a reason
(because/since/when, "sad THAT/ABOUT/TO SEE…", or a separate sentence describing what happened), a request
(I'd like / could you / can u / please / pls / let's / bring it back / join us / you're welcome to…), and no blame
("you always", "your fault", "you ruined", insults aimed at the dragon). "I feel stupid" is not blame.
If Claude is enabled, a letter the offline reader accepts is never rejected because of the AI. With ANTHROPIC_API_KEY set,
Claude classifies the letter into the same schema (`/api/valeria/raven`) and writes the dragon's reply.
Snack bribes (button in the header, or mentioning Nutella/Bueno) never work — comic relief only.
The snack button serves lines from a 75-line pool (`snacks.ts`, stage-aware, no-repeat shuffle persisted per run;
lines only recycle after all that fit the stage were used). With ANTHROPIC_API_KEY, `/api/valeria/snack` asks Claude
for a brand-new line in the same logic (given the snack, stage and last 5 lines; rejected if > 200 chars, too similar,
or if it claims the bribe worked) — pool line on any failure. Never in e2e.

Then press **Claim the dessert buffet**.
