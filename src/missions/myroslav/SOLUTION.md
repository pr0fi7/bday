# Myro — "The Final Rally" (ORGANIZER ONLY)

Coordinates are metres on our half: x 0 = left sideline … 9 = right, y 0 = net … 9 = end line (feet positions).
Reference data in `solution.ts`; the reference rally policy is `bestDecision()` in `rally.ts`.
Many answers are accepted — the validator re-runs the overlap rules, the reception heatmap, and replays the whole
tiebreak with that formation's pass window.
Design estimate ~3–5 min (whiteboard 1.5–3, tiebreak 1–2), automation-verified, NOT human-tested.

## Part 1 — Fix the whiteboard (serve-receive, we receive at 14:14, setter in zone 1)
Rotation: S z1 · OH1 z2 · MB1 z3 · OPP z4 · OH2 z5 · L z6 (libero replaces MB2).
Goals: legal at the serve contact (receiving team, judged by feet, neighbours only), reception rating ≥ 85 %,
setter ≤ 3 m from ◎ (6,1).
The aha: OH1 "The Cannon" is a terrible passer → two-passer reception (L + OH2), OH1 stays at the net,
the setter hides right behind OH1 (behind z2, right of the libero in z6).

Controls: **tap a player, then tap the spot** (a banner says who is picked), or drag. Tokens are ~36 px with a
~52 px finger ring; while a player is picked, tapping the ring of another token places him there (so players can stand
close). "↺ Reset to the assistant's draft" restores the start.

Known-good: OPP (1.5,1.2) · MB1 (4.5,1.2) · OH1 (7.5,1) · S (8.3,1.8) · OH2 (2.3,6.2) · L (6.4,6.2).
Variants work (L/OH2 anywhere around x≈2–3 / 6–7, y≈5.5–7). A 3-passer W with OH1 passing fails the rating.
The first overlap fault triggers meme interrupt #0.

### The formation matters in the rally
The AI scouts us too: **it serves at our weakest reception square** (🎯 on the board and on the match court).
That square's quality sets the green (A-pass) window of the pass meter (`passWindow` in `rally.ts`):
- ≥ 80 % → wide (|v| ≤ 0.40 = A, ≤ 0.75 = B) — the reference formation's weakest square is 85 %.
- 60–79 % → normal (0.25 / 0.55). < 60 % → narrow (0.15 / 0.45).
Of ~900 sampled formations that pass the 85 % gate, the median weakest square is ~61 % — so a carefully shaped
two-passer reception is rewarded with a much easier pass. A C pass still always leaves a killing option.

## Part 2 — The tiebreak (5th set, 14:14, first to 15, win by 2)
The AI serves first. Win while receiving = SIDE-OUT: we rotate (setter z1→z6→z5…) and serve. Win on our serve = point,
keep serving. Lose on our serve = they get the serve (no rotation for us). Losing the set → "Replay from 14:14"
(new seed) or "Fix the whiteboard first".

- **Pass**: tap PASS! when the needle is in the green (sweep 2.4 s per cycle) → A (all options), yellow → B
  (no quick / dump), red → C (high ball outside only).
- **Attack**: every hitter button shows the block he will actually face after the slides ("open net",
  "1 blocker · takes LINE/CROSS", "double (1 slides over)", "middle JUMPED with him"). Shots can be tapped on the court.
  - Open net → LINE/CROSS. Single blocker → hit the other side (or TOOL if he takes LINE). Double → TOOL.
    Triple → only a TIP when "Nobody covers the tip". Quick into a "JUMPED!" middle = stuffed; the pipe then faces nobody.
  - OPP "Diesel" is tired: his spikes/tools get dug. Setter dump only when the setter is front row (A pass).
  - Back-row attacks (pipe, OPP back-row D) take off behind the 3 m line; the libero never attacks, blocks or serves.
  - Every generated situation has at least one killing read (unit-tested). The AI digs a correct kill only rarely
    (12 %, max ONE per rally) → free ball (easy A-pass attack) or counter-attack (block call, then attack again).
- **Serve** (court or the six buttons): best zones Short right (AI-7, 37 %) and Deep left (AI-4, 44 %).
  ≥ 70 % zones = AI quick kill.
- **Block call**: AI-4 → Close cross · AI-7 → Close line · AI-9 → Stay home for the tip.
  Serving at AI-7 → AI-4 attacks (cross); serving at AI-4 → AI-9 attacks (tip). Correct call after a < 50 % serve =
  STUFF BLOCK point.

Perfect play wins 16:14 in two rallies (3–6 decisions; unit test: 500/500 seeds, ≤ 8 decisions). Informed play never
loses a point; the only randomness is the rare AI dig (prolongs) and the 30 % ace (helps).

## Known simplifications / gaps (from the assessment; deliberate for a 5-minute party game)
- Only the receive formation for the puzzle rotation (setter z1) is drawn; later receives reuse its weakest-square
  quality ("same reception principles").
- Hitters attack from standard spots after the switch: OH from our left, OPP from the right, even though at the serve
  OH1 stands front-right (z2) and OPP front-left (z4) — that switch is normal in a 5-1.
- Tips ignore block size; OPP spikes are always dug; who serves is cosmetic (only the zone matters); short serves are
  not part of the reception heatmap (cells start at 4 m); AI-7 never attacks off our serve; sets fixed at 2:2.
- The overlap rule is applied to the receiving team only (the FIVB 2025 change frees the serving team); the classic rule
  for the receiving team is unchanged, so the puzzle is correct under both.
- Validation replays the client log: the seed is client-chosen and pass values client-reported (tamper-able with dev
  tools; acceptable for a party game).
- No keyboard alternative for dragging other than tap→tap; pass also works with Space/Enter.

## Personal message
`identityTheme`/`appreciation` live in `src/content/friends.ts` (owned by the content agent).
