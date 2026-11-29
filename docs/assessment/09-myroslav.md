## 8. The Final Rally — Myroslav (`myroslav`)

**Who this is for.** Myroslav plays high-level volleyball. `src/content/friends.ts` dossier: "Clearance: CENTRE COURT. High-level volleyball. Vertical jump: classified." Tagline: "Fifth set, 14:14. Fix the rotation, read the block, win by two." His `identityTheme` and `appreciation` fields are still organizer placeholders (`"[ORGANIZER: add what Myroslav means to you here]"`, `"[ORGANIZER: write your personal message to Myroslav here. This placeholder is intentionally left blank.]"`), so the only personal input is "plays volleyball at a high level". The game is meant to suit him because it uses real volleyball knowledge: the overlap rule at serve contact, building a serve-receive formation around a weak passer, reading the block, serving at the weakest passer according to a scouting report, and calling the block from scouting tendencies.

**Concept in one paragraph.** The opening hook (shown by the shell before the mission): "FIFTH SET, 14:14. The AI drew the reception on a whiteboard. It drew it upside down." Myroslav's team "MYRO UTD" plays "THE AI" in a deciding 5th set (sets 2:2) at 14:14, first to 15, win by two. Part 1 is a timeout: he fixes the assistant coach's whiteboard (a top-down court where he drags 6 player discs) so the serve-receive formation is legal and smart. Part 2 is the tiebreak itself, played as a chain of fast tactical decisions (pass timing, set choice + shot, serve target, block call) with a seeded random element. The look is a TV sports broadcast: navy background (#081329), gold accent (#ffb703), orange court, a red "LIVE" scoreboard with sets and points and a serve indicator (🏐), a commentator caption bar ("🎙️") above the court, a scrolling "COMMENTARY" ticker at the bottom with 10 joke headlines, diagonal gold/navy "▶ REPLAY" wipes between phases, and big rotated result stamps on the court ("KILL!", "STUFFED!", etc.). The tone is deadpan sports commentary with Ukrainian/Belgian everyday jokes (varenyky, Nova Poshta, borshch).

**Target time / difficulty.** Estimates (not measured in play-tests):
- A volleyball player: Part 1 about 2–4 min, Part 2 about 1–3 min. Measured with the reference policy over 2,000 seeds, perfect play always wins **16:14 in exactly 2 rallies**, taking 3–8 decisions (4 in 58.5% of seeds, 3 in 22.6%).
- A non-expert with a helper: about 8–15 min. Part 1 needs the overlap rule (explained in hint 1) and the reception heatmap. Part 2 needs the block-read labels, which are shown in plain text under every hitter.
- The "aha" (per SOLUTION.md and the code): OH1 "The Cannon" is a terrible passer (0.3). The fix is to take him out of reception and use a two-passer reception (Libero + OH2). OH1 stays at the net, and the setter (zone 1) tucks in directly behind OH1, near the net and right of the libero. A second, smaller aha in Part 2: the label under each hitter shows the block he will face **after** the blockers slide. Read it, then hit away from it, tool it, or tip.

---

### Player flow, step by step

#### Global chrome (both stages)
- Top bar: scoreboard with a "LIVE" badge (pulsing dot). Two rows: `MYRO UTD` (gold stripe) and `THE AI` (light-blue stripe). Each row has a 🏐 serve marker, sets = 2 and points. A gold label box shows `SET 5 · TIMEOUT` (Part 1), `SET 5 · TO 15` (Part 2) or `FULL TIME` (set over). On screens ≥ 640 px a right-side label shows "THE FINAL RALLY" / "Timeout · whiteboard" or "Tiebreak · win by 2". The gold label box and this right-side text are hidden at 390 px width.
- Commentator caption (under the top bar). It is colour-coded by tone: navy = info, red = bad, green = good. All feedback lines below appear here.
- Bottom ticker labelled "COMMENTARY". It scrolls (90 s loop, static with reduced motion) through these lines:
  "BREAKING: the AI attempted to block with a spreadsheet" · "Statistics desk: 100% of spikes eventually go down. Gravity remains undefeated" · "Replay shows the ball was IN. The AI responds with a 40-slide PowerPoint saying OUT" · "Myroslav's vertical jump has been reclassified as low orbit by the space agency" · "Reminder from the federation: the net is not a hammock" · "Local grandma in row 3: 'In my day we served underhand and we were grateful'" · "Sponsor message: borshch, the official isotonic drink of rotation 4" · "The AI requests a video challenge. The video is of a cat" · "Commentator update: still has voice. Estimated remaining: two rallies" · "Weather on court: 100% chance of spikes, scattered pancakes near the end line".
- All mission state (stage, formation, seed, decision log, attempt number, interrupt flags) is persisted. After a reload the caption replays the last decision's commentary, or shows "Welcome back to the tiebreak. Same score, same nerves. Play on."

#### Stage 1 — "Fix the assistant's whiteboard"
Initial caption: "5th set, 14:14, first to 15 and win by two. The assistant coach drew our reception on the whiteboard. It is… a choice. Fix it."

What is on screen (desktop: board left, panel right; at 390 px everything stacks in this order: header card → trait cards (2 columns) → board → goals + lock button):
- Header card (verbatim):
  - small gold line: `14:14 · SET 5 · WE RECEIVE · SETTER IN ZONE 1`
  - title: `Fix the assistant's whiteboard`
  - text: "Two overlaps, and the reception is… questionable. Drag players (or tap one, then a spot) until all 3 goals are ✓."
- Six trait cards. Each has a colour dot, role, nickname and blurb (see Rules for the numbers):
  - OH1 "The Cannon": "Best attacker. Passes like a fridge."
  - OH2 "Velcro": "Glue hands in reception. Smart, not scary."
  - L "The Floor": "Has never met a serve he didn't like."
  - S "The Brain": "Sneaky dump when front row. Must NOT pass."
  - MB1 "Lightning": "Fastest quick in the league."
  - OPP "Diesel": "Huge arm, empty tank in set 5. Gets dug."
- The board: an SVG of our half (9 × 9 m, orange), seen from behind our end line with the net at the top. Above the net is a strip labelled "THE AI SERVES ↓". It shows axis ticks 0–9 on the bottom and left, the 3 m attack line (solid), a faint dashed line at 3.5 m (the "receiver" threshold, unlabelled), and a gold ◎ setting target at (6, 1).
  - 18 heatmap squares (1.5 × 1.5 m) cover the back court from y = 4 to 8.5. Colours: green ≥ 0.8, yellow ≥ 0.55, orange ≥ 0.3, red below.
  - Six coloured discs: S gold, OH1/OH2 blue, MB1 green, OPP red, L white. Each has a `z<zone>` tag under it.
  - Dashed lines connect every overlap-neighbour pair. A pair in fault turns into a thick red dashed line, and both discs get a red outline.
  - Legend under the board: "■ good pass · ■ shaky · ■ ace waiting" and "dashed = overlap neighbours · ◎ = setting target".
- Goal list. Live checkboxes, labels verbatim with live numbers:
  1. `Legal at the serve contact (no overlap)`
  2. `Reception rating ≥ 85% (now NN%)`
  3. `Setter ≤ 3 m from ◎ (now N.N m)`

  Under the goals, each current fault is listed in red with a "⚠" prefix. The button `Lock it · let them serve ▶` stays disabled until all three goals are ✓.

Starting position (the assistant's "DRAFT"):
- OPP (1.5, 1.2), MB1 (4.5, 1.2), OH1 (5.0, 5.6), OH2 (1.6, 6.2), L (7.6, 6.2), S (7.0, 4.2).
- All three goals fail at the start: reception 62%, setter 3.4 m, and two overlap faults:
  - "OVERLAP! S (zone 1) is not behind OH1 (zone 2). That is not a formation, that is a queue at the Nova Poshta office."
  - "OVERLAP! L (zone 6) must stay left of S (zone 1). They are doing a tango. Illegal tango."
- (The 2-fault "OH1 in the middle of a 3-passer W" draft is the joke that the opening hook calls "upside down".)

Controls:
- Drag a disc with mouse or finger (movement beyond 7 px counts as a drag), or tap a disc (dashed selection ring) and then tap any spot.
- Positions snap to 0.1 m and are clamped to x −0.9…9.9, y −0.4…9.6, so a player can be placed slightly outside the court.
- The board uses `touch-action: none`, so dragging works on mobile without scrolling the page.

Feedback after every drop. Exactly one caption, checked in this priority order:
1. Any fault → the first fault message (red), e.g. "OVERLAP! OH2 (zone 5) is not behind OPP (zone 4). The second referee is reaching for the whistle like it is the last varenyk on the plate." The **first** fault in the session also triggers meme interrupt #0, a shell overlay that auto-dismisses after 5 s: "📣 The referee requests that the AI stop serving with its feet."
2. Legal but OH1 is the nearest receiver for at least one heat cell → "Legal… but their server just licked his lips: OH1 "The Cannon" is in the reception again."
3. Legal but the setter owns a heat cell → "The setter is in the reception. Who sets if the setter passes? Exactly."
4. All goals met → "Legal AND smart. The AI's scouting laptop just blue-screened." (green)
5. Otherwise → "Legal. Keep shaping it — watch the heatmap and the setter."

Pressing Lock:
- In a live game a full-screen "▶ REPLAY / 14 : 14" wipe plays for 1.1 s.
- Caption: "Formation locked. The AI tosses the ball… here comes the serve. Set 5, 14:14."
- Stage 2 opens. Until the first decision, the caption shows: "The AI serves. Get the pass up — the better the pass, the more options your setter has."

#### Stage 2 — The tiebreak
Layout:
- Desktop: the match court (max 420 px wide and at most 44% of viewport height) on the left, the decision panel on the right. At 390 px the panel sits under the court.
- The court shows both halves: THE AI's half on top (dark orange), the net, and our front court below with 3 m lines.
- Two chips above the panel: `Rotation: S in zone N` and either `We serve (<role>)` or `The AI serves — we receive`.

There are four decision types. The engine state determines which panel is shown.

**(a) Receive / Pass** (when the AI serves)
- Panel title: "🏐 The AI serves. Pass it!" On the court, a small "server" dot sits behind the AI end line.
- A horizontal meter (red track, yellow middle band, green centre band) with a white needle. The needle sweeps left→right→left continuously as a triangle wave, one full back-and-forth every 1.8 s (12 s in automated-test mode). It starts at the far left.
- A big "PASS!" button. Its colour follows the current zone: green = A, yellow = B, white = C. Tap it on pointer-down, or press Space/Enter.
- Caption under the button: "Green = A pass (all sets) · yellow = B (no quick/dump) · red = C (high ball only). Tap or Space."
- Result caption (verbatim):
  - A: "Perfect pass — every option is open. Read their block."
  - B: "OK pass — setter is off the net: no quick, no dump."
  - C (red tone): "Bad pass! Only a high ball outside. Their block will be ready."

**(b) Attack** (after our pass, after an AI free ball, or after a successful dig)
- Panel title: "Attack · pass A/B/C" or "Transition attack · pass A/B/C".
- Block description: one `CONFIG_TEXT` line (see Rules) + "Defender UP for tips." (red) or "Nobody covers the tip." (green).
- "1 · SET WHO?": one button per available attack option, showing its label (e.g. "OH1 outside", "MB1 quick (1st tempo)", "OPP right side", "OH2 pipe (back row)", "OPP back-row D (zone 1)", "Setter dump"), the player's nickname, and a yellow "✋ <block read>" line, e.g. "✋ double (1 slides over)", "✋ 1 blocker (late) · takes CROSS", "✋ open net", "✋ middle JUMPED with him", "✋ setter tip · no block", "✋ triple (2 slides over)".
- "2 · WHICH SHOT?": `LINE`, `CROSS`, `TIP`, `TOOL (block-out)`. These are disabled until a hitter is chosen. For the setter dump only TIP is enabled.
- On the court:
  - AI blockers appear as red "✋" boxes at our-left / middle / our-right. A committed middle is drawn higher and labelled "JUMPED!". A lone blocker shows "takes LINE" / "takes CROSS".
  - Three AI back-row defenders are drawn; when tip cover is on, one stands short labelled "UP for tips".
  - Our hitters are coloured discs and can also be tapped to choose them.
  - When a hitter is selected: yellow arrows show blockers sliding over from the middle, and a badge shows "OPEN NET" / "1 BLOCK · TAKES LINE|CROSS" / "DOUBLE BLOCK" / "TRIPLE BLOCK" / "MIDDLE JUMPED". Dashed shot lines with tappable "LINE/CROSS/TIP/TOOL" pills also appear (a second way to submit the shot).
- After the decision a ball animation plays (0.55 s) and a stamp appears. Stamps: "KILL!", "STUFFED!", "OUT!", "DUG!", "FREE BALL!", "ACE!", "BLOCK!", "AI POINT!". The outcome text goes to the caption (see the outcome table in Rules).

**(c) Serve** (when we serve)
- Panel title: "🎯 Our serve · <role> (<nickname>)". The server is whoever is in zone 1 of the current rotation.
- Text: "Tap a zone on the court. % = their pass success there (red = they shank it)." Below it is the scouting list for the three AI hitters (see (d)).
- On the AI half, six tappable rectangles show the opponent's pass success: deep row L/M/R = 44% AI-4, 88% AI-L, 72% AI-7; short row L/M/R = 61% AI-4, 66% AI-L, 37% AI-7. Colours: red < 50, amber 50–69, green ≥ 70.
- Serve is chosen **only** by tapping the court (there are no buttons).

**(d) Defend / Block call** (when an AI hitter attacks)
- Panel title: `🛡️ AI-x "<nick>" is coming. Block call?`. The scouting list highlights that hitter:
  - AI-4 "Big Data" — "Outside. Under pressure: CROSS, every time."
  - AI-7 "Autopilot" — "Outside. Hits LINE. Can't pass short serves."
  - AI-9 "Autocomplete" — "Opposite. Sees a block → TIPS."
- Three buttons (1 column on mobile, 3 on desktop): "Close line", "Close cross", "Stay home for the tip". The court shows the AI hitter marked "ATTACKING" and our three gold blockers at the net.

**After every point**
- The panel is replaced by a hold card with a heading: "POINT MYRO UTD", "SIDE-OUT · WE ROTATE AND SERVE" or "POINT THE AI".
- The card also shows the new score, the explanation text, and a "Next rally ▶" button. The next decision is not shown until this button is pressed.
- On a side-out, a "▶ REPLAY / Side-out!" wipe also plays (live game only).
- The first time we win a point that brings us to ≥ 15, meme interrupt #1 fires: "📣 Crowd chant detected: 'MY-RO-SLAV! MY-RO-SLAV!'"

**End of set**
- Won: a gold card with:
  - "FULL TIME · 3 : 2"
  - "Myro Utd 16 : 14 The AI" (actual score)
  - "Send the match report (formation + every decision) to the federation for video review."
  - button "Submit match report ▶"

  This submits `{formation, seed, decisions}` to the validator. On rejection the caption says "VAR review overturned it: <reason>" and a red box shows the reason plus a "Back to the whiteboard" button. On success the shell shows the reward screen with the victory line "TIEBREAK WON. The commentator has lost his voice."
- Lost: a red card with "The AI takes the set X:Y", "The commentator has fainted. The federation agrees to replay from 14:14." and a "Replay from 14:14" button. The button clears the decision log and draws a **new random seed**; the formation is kept. Caption: "The federation orders a replay out of pity. 14:14 again, the AI serves. Breathe."
- If the engine rejects a decision (not reachable through normal UI): caption "The referee refuses: <error>".

---

### Rules, data and formulas

#### Coordinates, roster, rotation
- Our half: x 0 (left sideline) … 9 (right sideline), y 0 (net) … 9 (end line), in metres, seen from behind our end line. Positions are the players' **feet**.
- Zones: 4 front-left, 3 front-middle, 2 front-right, 5 back-left, 6 back-middle, 1 back-right.
- Serving order (5-1 system): S, OH1, MB1, OPP, OH2, MB2. With the setter in zone z, the player at index k is in zone ((z − 1 + k) mod 6) + 1.
- Puzzle rotation (setter in zone 1): S z1, OH1 z2, MB1 z3, OPP z4, OH2 z5, MB2 z6. The libero replaces whichever MB is in the back row, so here L replaces MB2 in z6.
- Side-out rotation: setter zone 1→6→5→4→3→2→1. The server is whoever is in zone 1 (setter z1 → S serves; z6 → OH1; z5 → MB1; z4 → OPP; z3 → OH2; z2 → MB2).

#### Player traits (`TRAITS`)
| Role | Nick | pass (0–1) | power (1–3) |
|---|---|---|---|
| OH1 | The Cannon | 0.30 | 3 |
| OH2 | Velcro | 0.90 | 2 |
| L | The Floor | 0.95 | 0 |
| MB1 | Lightning | 0.30 | 3 |
| MB2 | The Wall | 0.30 | 2 |
| OPP | Diesel | 0.45 | 1 |
| S | The Brain | 0.10 | 1 |

`pass` drives the reception heatmap. `power` ≤ 1 means a spike or tool that would otherwise succeed is "dug" instead.

#### Overlap rule (`checkOverlap`)
- The rule follows the FIVB rule as the code comment describes it ("since the 2025 rules"). It is checked only for the receiving team, by the feet, at serve contact. Only neighbours are compared.
- Front/back pairs (4,5), (3,6), (2,1): the back player's y must be **strictly greater** than the front player's y.
- Left/right pairs (4,3), (3,2), (5,6), (6,1): the left player's x must be **strictly less** than the right player's x.
- Out of court: any player with x or y outside [0, 9] → "`<ROLE> (zone N) is outside the court. Spectating is not a position.`"
- Fault message formats, with a joke chosen by pair index:
  - front/back: "OVERLAP! B (zone b) is not behind F (zone f). <joke>". Jokes for pairs (4,5)/(3,6)/(2,1):
    - "The second referee is reaching for the whistle like it is the last varenyk on the plate."
    - "Replay confirms it. The AI is already writing a press release."
    - "That is not a formation, that is a queue at the Nova Poshta office."
  - left/right: "OVERLAP! L (zone l) must stay left of R (zone r). <joke>". Jokes cycle over "They are doing a tango. Illegal tango." / "The line judge has removed his glasses in disbelief." / "Even the scoreboard is confused, and it is a lightbulb."
- Diagonal pairs (e.g. 4 vs 6) are not compared, which is correct per the real rule.

#### Reception heatmap (`receptionMap`)
- Receivers: players with y ≥ 3.5 m (RECEIVE_LINE). Anyone closer to the net does not receive.
- Serve targets: an 18-cell grid with centres x ∈ {0.75, 2.25, 3.75, 5.25, 6.75, 8.25} × y ∈ {4.75, 6.25, 7.75}.
- For each cell the **nearest** receiver (Euclidean distance d) takes the ball. Cell quality = `pass(receiver) × reach(d)`, where `reach(d) = 1` if d ≤ 2.1 m, else `max(0.2, 1 − (d − 2.1)/3)`. With no receivers, quality = 0.
- Reception rating = mean of the 18 cell qualities. Threshold: ≥ 0.85 (displayed rounded to %).
- Measured values:
  - DRAFT: 62% (OH1 owns 6 cells, S 2).
  - Reference solution: 91% (OH2 9 cells, L 9).
  - A legal 3-passer W with OH1 receiving (OH1 (7.5,5), S (8.3,5.5), L (4.5,6), OH2 (1.6,6)): 67%. It fails, and its setter is 5.1 m from ◎.
  - Best two-passer layout found in a grid search: about 92%.
  - Holding the other four players at the reference spots and putting OH2 and L on the same y: the formation passes for y from 5.25 to 7.25, OH2 x roughly 0.5–3.75, L x roughly 5–8.25 (923 of 5,168 sampled combinations).

#### Setter constraint
Distance from S to ◎ (6, 1) ≤ 3.0 m. Example values:
- S at (8.3, 1.8) → 2.4 m (pass)
- S at (7.0, 1.2) → pass
- S at (8.9, 3.5) → fails the distance goal

Because S (z1) must be behind OH1 (z2) and right of L (z6), the setter has to tuck in just behind OH1 near the net.

#### Formation success
All six players placed, zero faults, rating ≥ 85%, setter ≤ 3 m. These are the three goals; the "All six players on court" goal only appears if a position is missing.

**The formation has no effect on Part 2.** The match always starts in the setter-zone-1 rotation, and the pass/attack engine does not read the formation positions.

#### Tiebreak state machine (`replay`)
- Start: 14:14, the AI serves, setter zone 1. Set ends when either side has ≥ 15 points **and** leads by ≥ 2 (so it can run beyond 15, e.g. 17:15).
- We win a point while receiving → **side-out**: point to us, we serve, the setter zone advances 1→6→…
- We win a point while serving → point to us, we keep serving, no rotation.
- AI wins a point while we serve → point to the AI, the AI serves, **no rotation** for us.
- AI wins a point while it serves → point to the AI.
- The AI-dig counter resets every point. Max 400 decisions per log.
- Phases: `receive` → `attack` → (point | AI counter) ; `serve` → (point | `defend`) ; `defend` → (point | `attack`).

#### Pass quality
- The UI needle value v ∈ [−1, 1] is a triangle wave (1.8 s per full cycle). The logged value is rounded to 0.001.
- |v| ≤ 0.25 → A (green), |v| ≤ 0.55 → B (yellow), else C (red). Fraction of sweep time: A 25%, B 30%, C 45%. Each green crossing lasts about 0.225 s at live speed.

#### Attack options (`attackOptions`) — depend on rotation and pass
- OH outside: always available. Spot L, tempo "fast" on an A pass, "high" otherwise. Uses whichever OH is in the front row.
- MB quick (1st tempo): A pass only. Spot M, tempo quick. Front-row MB.
- OPP: front-row OPP → "OPP right side", spot R, fast on A / high otherwise. Back-row OPP → "OPP back-row D (zone 1)", high, only on A/B.
- Pipe (back-row OH): A/B only. Spot M, tempo pipe.
- Setter dump: only when the setter is front row and the pass is A. Spot R; the shot is always a tip.

Resulting option lists:
- Setter z1 (the opening rally): A = OH1 outside, MB1 quick, OPP right side, OH2 pipe. B = OH1 outside, OPP right side, OH2 pipe. C = OH1 outside, OPP right side.
- Setter z6: the same, with OH2 outside and OH1 pipe.
- Setter z4/z3/z2: the OPP is back row and the dump is available on A. A C pass leaves a single option (OH outside, high ball).

#### Block configurations (seeded per attack situation)
| Config | Blockers (our L / M / R) | On-screen text |
|---|---|---|
| stackLeft | L, L, R | "Two blockers stacked on our left, one on the right, nobody in the middle." |
| stackRight | L, R, R | "Two blockers stacked on our right, one on the left, nobody in the middle." |
| commitMiddle | L, M (committed), R | "Their middle is COMMIT-jumping on our quick. Wings are one-on-one." |
| bunch | M, M, M | "All three bunched in the middle, reading the setter." |
| readSpread | L, M, R | "Spread block, their middle is reading and ready to slide." |

- Pool by pass quality (uniform pick): A = stackLeft, stackRight, commitMiddle, bunch; B = readSpread, bunch, stackLeft, stackRight; C = readSpread, stackLeft, stackRight.
- Per situation, also seeded with 50/50 each: the shading of each spot (line/cross) and `tipCover` (an AI defender "UP for tips").

#### Effective blockers (`effectiveBlockers`)
Let `at(s)` = blockers standing at spot s and `midFree` = un-committed blockers at M.
- dump: 0
- quick: `at(M)`. A committed middle counts here, but the commit rule below overrides it.
- pipe: `midFree`
- fast (A-pass wing): `min(3, at(spot) + (bunch ? 1 : 0))`
- high (B/C wing, back-row D): `min(3, at(spot) + min(midFree, bunch ? 2 : 1))`. The high ball gives the middle time to slide.

Lone-blocker shading (`shadeFor`): if a blocker started at that spot, his seeded shading applies. A blocker who slid over from the middle always "takes CROSS" (late, on the inside).

Worked examples:
- Setter z1, A pass:
  - stackLeft → OH1 double, MB1 quick open net, OPP single (his shading), pipe open net.
  - commitMiddle → wings single, quick = "middle JUMPED with him", pipe open net.
  - bunch → wings "1 blocker (late) · takes CROSS", quick triple, pipe triple.
- B pass, readSpread: OH1 and OPP get "double (1 slides over)"; the pipe faces a single who shows his own shading.

#### Attack resolution (`resolveAttack`), in evaluation order
Rules are checked top to bottom; the first that applies decides the outcome.
1. Quick vs a committed middle → **STUFFED**, whatever the shot: "Their middle jumped WITH <role> — that's what a commit block is for. STUFFED. Should've gone pipe."
2. Dump or TIP:
   - tipCover → **DUG**: "<role> tips… straight to the AI defender standing up behind the block. They saw that coming."
   - else **KILL**: "<role> tips it over the hands. Nobody home behind the block!"

   The number of blockers is irrelevant for tips, so a tip beats even a triple when nobody is up.
3. TOOL:
   - 0 blockers → **OUT**: "<role> aims a block-out… at a block that isn't there. Ball lands in row 12."
   - 1 blocker shading cross → **OUT**: "The single blocker was shading cross — no outside hand to wipe. <role>'s tool sails out."
   - ≥ 3 blockers → **STUFFED**: "Tooling a triple block is like tooling a wall. STUFFED."
   - power ≤ 1 (OPP) → **DUG**: "<role>'s tired arm: the block-out dribbles off the hands and gets dug."
   - else (double, or single shading line) → **KILL**: "<role> wipes it off the outside hand. Block-out, point!"
4. LINE/CROSS into ≥ 2 blockers → **STUFFED**:
   - high ball: "High ball = time for their middle to close. <role> spikes into a well-formed double. STUFFED."
   - otherwise: "<role> hammers into a double block. STUFFED. Physics is undefeated."
5. LINE/CROSS into a single blocker whose shading equals the shot:
   - OH1 → **DUG** "The blocker took <shot>, The Cannon still blasts a touch off the hands… and the AI digs it."
   - others → **STUFFED** "The single blocker was sitting on <shot>. <role> hits right into the hands. STUFFED."
6. Power ≤ 1 (OPP) → **DUG**: "<role> swings, but set 5 legs say no. The AI back row digs it easily."
7. Otherwise **KILL**:
   - pipe with 0 blockers: "Their middle already jumped — <role>'s pipe from behind the 3 m line meets an empty net. KILL!"
   - other 0-blocker: "<role> sees an empty net and does not say no. KILL!"
   - single: "<role> goes <shot>, away from the blocker. KILL!"

Seeded post-processing:
- A KILL while fewer than 2 AI digs have happened this rally becomes **DUG** with probability 0.20: "Right call, great swing… and the AI libero pulls off a ridiculous dig. Rally continues!"
- A DUG when the AI has already dug twice this rally becomes a **KILL**: "<first sentence of the dug text>. The AI dives… and its battery dies mid-air. Point!"
- So each rally has at most 2 AI digs. After the second one, any non-STUFFED/non-OUT attack scores.

After a DUG (our attack kept alive by the AI), 50/50 seeded:
- **FREE BALL**: "The AI can only push a free ball back. Gift! Easy perfect pass." → transition attack with an **A** pass.
- **AI counter-attack** by a random hitter (AI-4/7/9): `The AI sets AI-x "<nick>" for the counter-attack. Block call?` → defend phase with "dig" stakes.

Only four outcomes lose a point: STUFFED, OUT, a wrong block call, or a serve into a ≥ 70% zone. DUG never loses a point directly.

#### Serve (`SCOUT`, seeded)
| Zone | Passer | AI pass % |
|---|---|---|
| Deep left | AI-4 | 44 |
| Deep middle | AI-L | 88 |
| Deep right | AI-7 | 72 |
| Short left | AI-4 | 61 |
| Short middle | AI-L | 66 |
| Short right | AI-7 | 37 |

- ≥ 70% → **AI POINT** immediately: "<server> serves at <passer> (<pct>% passer). Perfect pass, their middle runs a quick, we never see the ball." If the passer is AI-L, the text adds "We served their LIBERO."
- Otherwise the AI attacker is AI-9 if the passer was AI-4, else AI-4:
  - < 50% and seeded roll < 0.30 → **ACE**: "<server> serves at <passer>'s weak spot (<pct>%)… ACE! It hits him on the shoulder and walks away."
  - < 50% otherwise → "<passer> shanks it (<pct>% zone). They must set a high ball to <hitter>. Block call?" → defend with "stuff" stakes.
  - 50–69% → "<passer> passes it OK (<pct>%). They set <hitter>. Block call?" → defend with "dig" stakes.

Zone → attacker pairs:
- Short right (AI-7 shanks) → AI-4 attacks → correct call Close cross.
- Deep left (AI-4 shanks) → AI-9 attacks → correct call Stay home for the tip.
- Short left (61%) → AI-9.
- Short middle (66%) → AI-4.

#### Block call (`defend`)
Correct call = the hitter's scouted tendency: AI-4 cross, AI-7 line, AI-9 tip. It is deterministic; no randomness.
- Correct, "stuff" stakes → **BLOCK** point: "Scouting pays! <hitter> goes <tendency> exactly as the report said. STUFF BLOCK!"
- Correct, "dig" stakes → "Read it! <hitter> goes <tendency>, we get a touch and dig it up. Transition attack!" → transition attack with a **B** pass.
- Wrong → **AI POINT**: `We called "<call label>". <hitter> hammers <tendency>.` (for AI-9: "tips into the empty middle"), followed by "The scouting report weeps quietly."

AI-7 can only appear as an attacker in an AI counter-attack after a dig. Serving never sets him.

#### Randomness and seed
- A seeded PRNG (mulberry32-style) drives everything: block configs, shadings, tip cover, 20% AI digs, free ball vs counter, counter hitter, 30% aces.
- Seed: a random integer 0–999,999 per attempt (7 in automated-test mode, then 8, 9, … per replay).
- The UI recomputes the whole state from `(seed, decision log)` after every decision. The validator uses the same function.

#### Fairness guarantees (from code + unit tests)
- Unit test: for every rotation (6) × pass quality (3) × 200 seeds, every generated attack situation has at least one option/shot that resolves to KILL before the 20% dig roll.
- Unit test: the on-screen block read always equals the engine's blocker count. For a lone blocker (hitters other than OPP/OH1), hitting the other side kills and hitting his shading is stuffed.
- With correct reads, a point can never be lost:
  - receive: a killing read exists; digs only prolong the rally and are capped at 2
  - serve: short right / deep left never give a direct AI point
  - defend: block calls are deterministic
- The reference policy (`bestDecision`: pass v = 0, serve short right, scouted block call, and any killing attack, else a "dug" one) wins 16:14 on 2,000 / 2,000 seeds tested. The unit test checks 200.
- The pass meter's green window is ±0.25 (25% of the sweep); the code comment calls it "a read game, not a reflex test".

---

### Win condition and validation
Success: win the 5th set (≥ 15 points and 2 clear) and press "Submit match report ▶". The evidence `{formation, seed, decisions}` is re-checked by `validate.ts` (pure):
1. Evidence missing / not an object → "No evidence submitted".
2. `checkFormation(formation)` must be ok. Otherwise → "Serve-receive formation rejected — <first fault message, or label of the first failing goal>" (e.g. "… — All six players on court", "… — Reception rating ≥ 85% (now 67%)").
3. `replay(seed, decisions)` must not error:
   - "Bad seed" (not an integer 0…1e9)
   - "No decision log"
   - "Decision log too long" (> 400)
   - "Decision N: …" with one of: "malformed", "the set is already over", "expected a pass" (wrong type or |v| > 1), "expected an attack", "option X is not available here", "unknown shot", "a setter dump is a tip", "expected a block call", "expected a serve".
4. The set must be over → otherwise "The set is not finished yet (us:them)".
5. The winner must be us → otherwise "The AI won the set them:us".

### Hints (verbatim)
1. "Read the player cards: one of your passers is a fridge, and the setter has to be near ◎ when the ball is passed. Overlap only compares neighbours (4-5, 3-6, 2-1 front/back; 4-3-2 and 5-6-1 left/right), only for the receiving team, by the feet, at the serve contact."
2. "Board: keep OH1 at the net (he attacks, he doesn't pass) and let L + OH2 split the court in two. The setter (zone 1) must stay behind OH1 and right of L — so tuck him right behind OH1 near the net. Rally: the ✋ line under each hitter is the block he will face after the slides — fast sets beat a slow middle; a high ball gives their middle time to form a double — then tool off the outside hand or tip if nobody stands up behind the block. Serve where the scouting map is red."
3. "Board: OPP (1.5,1.2) · MB1 (4.5,1.2) · OH1 (7.5,1) · S (8.3,1.8) · OH2 (2.3,6.2) · L (6.4,6.2). Rally: pass when the needle is in the green. Never tool with no block or vs a single blocker shading cross; never hit into a double; quick only if their middle didn't commit; pipe kills when their middle jumped. Serve short-right at AI-7 (37%). Block calls: AI-4 → close cross, AI-7 → close line, AI-9 → stay home for the tip."

### Exact winning walkthrough
1. **Whiteboard.** Move the discs to the reference positions:
   - OH1 → (7.5, 1.0)
   - S → (8.3, 1.8)
   - L → (6.4, 6.2)
   - OH2 → (2.3, 6.2)
   - OPP → (1.5, 1.2) and MB1 → (4.5, 1.2) (already there in the draft)

   The solver moves them in the order OH1, S, L, OH2, OPP, MB1. Goals read: legal ✓, reception 91% ✓, setter 2.4 m ✓.
2. Press **Lock it · let them serve ▶**.
3. **Pass**: tap PASS! (or Space) while the needle is in the green → A pass.
4. **Attack**: look at the "✋" line under each hitter and pick a combination that kills. Rules, in priority order:
   - "open net" (not a committed quick) → LINE or CROSS with OH1/OH2/MB (power ≥ 2). Never tool an open net.
   - "1 blocker … takes LINE" → CROSS, or TOOL; "takes CROSS" → LINE (OH1 is merely dug if he hits into the shading; the others are stuffed).
   - "double" → TOOL with an OH or MB (power ≥ 2). Never line/cross.
   - "triple" → TIP only if "Nobody covers the tip.", otherwise choose a different hitter.
   - "middle JUMPED with him" → do not use the quick; the pipe faces an open net.
   - "Nobody covers the tip." → a TIP by anyone (including the setter dump when available) kills regardless of block.
   - Avoid OPP "Diesel" spikes and tools (dug), unless the AI has already dug twice.
5. If the AI digs it (20% chance per kill, max 2):
   - FREE BALL → attack again with an A pass.
   - Counter-attack → make the scouted block call (AI-4 → Close cross, AI-7 → Close line, AI-9 → Stay home for the tip), which gives a B-pass transition attack, and attack again.
6. The kill is a side-out: 15:14. Press **Next rally ▶**. The setter goes to zone 6 and OH1 "The Cannon" serves.
7. **Serve**: tap the **short right** zone (37%, AI-7).
   - 30% chance: ACE → 16:14.
   - Otherwise AI-4 "Big Data" attacks → press **Close cross** → STUFF BLOCK → 16:14.

   (Deep left 44% also works: the call is then "Stay home for the tip" vs AI-9.)
8. FULL TIME card → **Submit match report ▶**.

### Other valid solutions / common wrong paths
Valid alternatives:
- **Formation**: any two-passer layout with L and OH2 roughly level at y ≈ 5.25–7.25, OH2 left of L, the front row (OPP, MB1, OH1) in front of them, OH1 out of reception (y < 3.5), and S behind OH1 and right of L within 3 m of ◎. Examples that the unit tests accept:
  - OH2 (2.6, 6.6) + L (6.6, 6.6)
  - OH1 (8, 2) + S (8.5, 2.6)
- **Match**: any sequence of reads that ends with us 2 ahead at ≥ 15, including a longer set such as 17:15. Every decision log that replays to a win under the stored seed is accepted.

Common wrong paths:
- **Formation**: keeping OH1 in the reception. A legal W with OH1 receiving rates 67%; the hint caption says "OH1 "The Cannon" is in the reception again".
- **Formation**: putting the setter in reception, or far from ◎.
- **Formation**: moving S in front of OH1 or left of L (overlap faults).
- **Formation**: putting S "behind OH1" but too deep (> 3 m from ◎).
- **Match**: tapping PASS early → C pass → only high balls, whose wings tend to face doubles.
- **Match**: the quick into a "JUMPED!" middle.
- **Match**: TOOL on an open net or against a single blocker shading cross.
- **Match**: LINE/CROSS into a double.
- **Match**: spiking with OPP (dug, not lost, but it prolongs the rally).
- **Match**: TIP when a defender is "UP for tips" (dug).
- **Serve**: the deep middle (88%, the libero) or deep right (72%) → immediate AI point.
- **Block call**: guessing instead of reading the scouting card → AI point.
- Losing the set shows "Replay from 14:14" with a new seed; the formation is kept.

### Optional AI (Claude) behaviour, if any
None. This mission has no API route (`src/app/api/myroslav/` does not exist) and makes no network calls. "The AI" opponent is the deterministic seeded engine in `rally.ts`.

### Side gags / decorative extras
- The broadcast chrome:
  - "LIVE" scoreboard with sets 2:2
  - the "COMMENTARY" ticker (10 lines quoted above)
  - the "▶ REPLAY" diagonal wipes ("14 : 14", "Side-out!")
  - spring-animated result stamps
  - a ball animation along the chosen shot line
- The commentator caption jokes in all fault, feedback and outcome texts (varenyk, Nova Poshta, tango, the lightbulb scoreboard, "Ball lands in row 12", "its battery dies mid-air", "The scouting report weeps quietly").
- Meme interrupts:
  - #0 on the first overlap fault: "📣 The referee requests that the AI stop serving with its feet."
  - #1 on our first point reaching ≥ 15: "📣 Crowd chant detected: 'MY-RO-SLAV! MY-RO-SLAV!'"
- AI player nicknames: "Big Data", "Autopilot", "Autocomplete".
- Dossier and corrupted record shown by the shell: "RECORD DAMAGED: the AI could not reconstruct this influence. Awaiting input from the Subject."

### Known limitations, placeholders, open questions for the reviewer
- **Personal content missing**: `identityTheme` and `appreciation` in `friends.ts` are explicit organizer placeholders. The reward screen will show placeholder text unless they are filled in.
- **Part 1 and Part 2 are decoupled**:
  - The formation does not influence the match: pass quality comes only from the timing meter, and attack options only from the rotation.
  - A volleyball expert may expect the reception layout to matter in the rally.
  - The formation is re-validated at submit even though it was already enforced by the disabled Lock button.
- **Validation trusts the client log**: the seed is chosen client-side (any integer 0…1e9 is accepted), and pass values are client-reported numbers (|v| ≤ 1). Someone with dev tools can submit `v = 0` and pick a favourable seed. This is acceptable for a party game, but it is not tamper-proof.
- **Very short when played well**: perfect play always ends 16:14 after exactly 2 rallies (about 3–8 decisions). The only variation is AI digs (≤ 2 per rally) and the 30% ace. Part 2 may be over in under a minute for an expert, so most of the mission's time sits in Part 1.
- **Simplified volleyball model** (by design; may irritate an expert):
  - The OH always attacks from our left and the OPP from the right, although the formation puts OH1 on the right and OPP on the left (they are assumed to switch after the serve).
  - Tips ignore block size entirely.
  - OPP spikes are always "dug" regardless of the block.
  - Serve outcome depends only on the zone percentage. Who serves (zone-1 player) is cosmetic.
  - The reception model ignores short serves (cells only at y 4–8.5).
  - "AI-7" never attacks off our serve.
  - Sets are fixed 2:2 and "FULL TIME · 3 : 2" is hard-coded.
- **The rules claim** "Since the 2025 rules this binds the RECEIVING team only" (code comment and hint 1). The reviewer may want to confirm this matches the FIVB rule version Myroslav plays under; it is the premise of Part 1.
- **The heatmap legend** shows three colours (green / yellow / red) but the board uses four (orange for 0.3–0.55 is unlabelled). The dashed 3.5 m "receiver line" that decides who counts as a receiver is drawn but not labelled or explained on screen.
- **Serve zones are tap-only on the SVG court**. There is no button or keyboard alternative, and on a 390 px screen the court is capped at 44% of viewport height, so zones are small.
- **Mobile, Stage 1**: the trait cards and header come before the board, so on a phone the goals and Lock button are below the board and the live goal list is off-screen while dragging. The captions provide the feedback instead.
- **"Replay from 14:14" keeps the formation and only re-rolls the seed.** There is no way to restart from the whiteboard after a loss except through the error box shown after a rejected submit.
- **Open question**: is a 25%-of-sweep green window at 1.8 s per cycle (≈ 0.225 s per crossing) too tight or too loose for a non-expert helper on a phone?
