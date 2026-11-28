# Myroslav — "The Final Rally" (ORGANIZER ONLY)

Coordinates are metres on our half: x 0 = left sideline … 9 = right, y 0 = net … 9 = end line (feet positions).
Reference data in `solution.ts`; the reference rally policy is `bestDecision()` in `rally.ts`.
Many answers are accepted — the validator re-runs the overlap rules, the reception heatmap and replays the whole tiebreak.

## Part 1 — Fix the whiteboard (serve-receive, we receive at 14:14, setter in zone 1)
Rotation: S z1 · OH1 z2 · MB1 z3 · OPP z4 · OH2 z5 · L z6 (libero replaces MB2).
Goals: legal at the serve contact (receiving team only, judged by feet), reception rating ≥ 85 %, setter ≤ 3 m from ◎ (6,1).
The aha: OH1 "The Cannon" is a terrible passer → two-passer reception (L + OH2), OH1 stays at the net,
the setter hides right behind OH1 (behind z2, right of the libero in z6).

Known-good: OPP (1.5,1.2) · MB1 (4.5,1.2) · OH1 (7.5,1) · S (8.3,1.8) · OH2 (2.3,6.2) · L (6.4,6.2).
Variants work (L/OH2 anywhere around x≈2–3 / 6–7, y≈5.5–7). A 3-passer W with OH1 passing fails the rating.
The first overlap fault triggers meme interrupt #0.

## Part 2 — The tiebreak (5th set, 14:14, first to 15, win by 2)
The AI serves first. Win while receiving = SIDE-OUT: we rotate (setter z1→z6→z5…) and serve. Win on our serve = point, keep serving.
Lose on our serve = they get the serve (no rotation for us). Losing the set → "Replay from 14:14" (new seed).

- **Pass** (receiving, wide window |v| ≤ 0.25, 1.8 s sweep): tap when the needle is in the green → A pass (all options), yellow → B (no quick / dump), red → C (high ball only).
- **Attack**: read the block + defence, pick hitter and shot (each hitter button and the court show the block he will actually face after slides, e.g. "double (1 slides over)", "1 blocker (late) · takes CROSS"). Shots can be tapped on the court too.
  - Every generated situation has at least one killing read (unit-tested), so a correct read never loses a point; only seeded AI digs prolong rallies.
  - Never spike line/cross into a double (2 blockers). High balls (B/C pass) let their reading middle close a double on the wing.
  - Tool (block-out) kills vs a double, or vs a single blocker who "takes LINE". Tool with no block or vs a blocker taking cross = OUT.
  - Single blocker: hit the other side. Tip kills unless an AI defender is "UP for tips".
  - Quick into a COMMIT ("JUMPED!") middle = stuffed; the pipe then faces nobody.
  - OPP "Diesel" is tired: his power shots/tools get dug. Setter dump only when the setter is front row (A pass).
  - The AI sometimes digs a correct kill (seeded, max 2 per rally) → free ball or counter-attack.
- **Serve**: best zones are short-right (AI-7, 37 %) and deep-left (AI-4, 44 %). ≥ 70 % zones = AI quick kill.
- **Block call**: AI-4 → Close cross · AI-7 → Close line · AI-9 → Stay home for the tip.
  Serving at AI-7 → AI-4 attacks (cross); serving at AI-4 → AI-9 attacks (tip). Correct call after a <50 % serve = STUFF BLOCK point.

Perfect play wins 16:14 in two rallies (≈ 4 decisions); typical play 4–8 rallies.

## Personal message
The appreciation text is a placeholder in `src/content/friends.ts` (`myroslav.appreciation`) — fill it in before the party.
