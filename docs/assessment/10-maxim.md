## 9. The Council of Nine — Maxim (`maxim`)

**Who this is for.** Maxim. From `src/content/friends.ts`:
- Dossier: *"Clearance: COUNCIL. Social sciences. Board games. Will defend you in an argument."*
- Identity theme: *"Longstanding friendship since school in Ukraine; a strong influence on the path to Belgium; kindness with backbone."*
- Corrupted record (the AI's wrong belief that the mission "repairs"): *"RECORD DAMAGED: AI believes the Subject arrived in Belgium by accident, via a wrong tram."*
- Opening hook: *"EMERGENCY COUNCIL SESSION. The AI has proposed turning the cinema into a parking lot. It was booed."*
- Tagline: *"€100,000, one historic cinema, four groups who all want it."*
- Victory line: *"MOTION CARRIED. The cinema survives. The pigeon concedes graciously."*

Fit: social sciences → a stakeholder negotiation built on the Fisher & Ury "positions vs interests" idea (the code comments cite it); board games → a tabletop look (meeples, cards, tokens, scoreboard); "will defend you in an argument" / "kindness with backbone" → an accessibility law that cannot be bargained away, a heckler to answer, and a mechanic that rewards listening (asking *why*) over buying people off. The "wrong tram" record appears as a dialogue topic ("origin"): every stakeholder answers a question about Ukraine/Belgium/the tram with a line saying nobody arrives by a wrong tram, only by friends.

**Concept in one paragraph.** Maxim is "Councillor Maxim", chair of a nine-seat town council in the fictional town of Zhovtobrugge, voting on how to spend €100k renovating the 1936 cinema "Kino Zirka". Four interest groups (Residents, Students, Shops, Cinema), each with a loud public demand and a hidden real need. The player (1) talks to each group's representative in a free-text chat to uncover their hidden need, which unlocks a free "deal token"; (2) builds a package from 5 policy cards (2 priced options each) plus deal tokens, watching four live approval meters; (3) tables the motion, which triggers a one-time "storm" news card that raises roof prices; (4) answers one heckler with a free-text one-liner (flavour only) and watches the 9 seats vote. Visual identity: green felt board-game table, wooden/brass trim, parchment cards, meeple figures in group colours (Residents green `#4f8a5b`, Students blue `#3b6ea5`, Shops amber `#c9822a`, Cinema red `#a8323a`), serif headings, a newspaper-style breaking-news card. Tone: absurd municipal comedy (47-page complaint in Comic Sans, a pigeon running for office, a heckler from 1987).

**Target time / difficulty.** SOLUTION.md states ~5–7 min. Expert estimate (someone who knows "ask why" negotiation framing and reads the meters): 4–6 min, mostly typing four questions and tapping ~9 controls. Non-expert with a helper: 7–10 min; the main risk is not realising that "What do you want?" never unlocks anything. Two "aha" moments: (a) in Talk, that asking *why* / "would X be enough?" opens a group up (the fallback lines literally say "Ask me WHY"); (b) after the storm, that the "give everyone their public demand" package (€100k → €110k) cannot work and the free deal tokens are what rebuild a majority under budget.

### Player flow, step by step

**Header (always visible).** Title "The Council of Nine", sub-line verbatim: *"Save Kino Zirka: ♿ every floor · 💰 ≤ €100k · 👍 3 of 4 groups"*. If the optional AI is enabled, a small green tag *"✦ live voices"* appears top-right.

**Tabs:** `1 · 🗣 Talk`, `2 · 🎲 Deal`, `3 · 🗳 Vote`. Talk and Deal switch freely. Clicking Vote does the same as the "🔨 Put it to the vote" button (see Stage 3). Tabs are disabled while the vote animation runs.

**Scoreboard (sticky under the tabs, all stages).**
- A budget bar (gold; red when over) with text `€{cost}k/€100k`. Before the storm news it shows pre-storm prices; after, post-storm prices.
- A legal badge `♿✓` (green) only when Step-free access = "Ramp + lift", otherwise `♿✗` (red).
- A count `N/4 YES` (green when N ≥ 3); on screens ≥ 640px it adds " · need 3".
- Four meeple meters, one per group: meeple face, group name (hidden under 480px width), `YES`/`NO`, and a coloured bar 0–100 with a white tick at 70. Faces: ⛔ if vetoed; otherwise 😍 (accepts and score ≥ 85), 😊 (accepts), 🤨 (score ≥ 55), 😒 (≥ 35), 😡 (< 35). Hover tooltip: the veto text, or `"{Group}: {score}/100 (needs 70)"`. Tapping a meter jumps to that group's Talk chat.

**Tutorial.** On first BEGIN of the mission (not in e2e test mode) a 5-card modal "Council of Nine · how to play" opens automatically; a floating "❔ How to play" button reopens it. Cards verbatim:
1. 🎯 **Your objective** — "Pass ONE motion that saves Kino Zirka: ♿ step-free on every floor, budget ≤ €100k, and at least 3 of the 4 groups voting YES."
2. 🧰 **Your tools** — "Top bar: 💰 budget, ♿ legal check, and one approval meter per group — past the white tick they say **YES**. Tabs: 🗣 **Talk** to the groups, 🎲 **Deal** to build the package, 🗳 **Vote**."
3. ▶ **How to play** — "🗣 Their loud demand is just a *position*. Ask **why** (type anything) until they reveal their real need → you win a free **deal token**. Then in 🎲 Deal, tap options on the cards (cost €) and drag deal tokens (free) into the agreement."
4. 🏆 **How you win** — "When ♿ is ✓, the budget fits and the scoreboard shows 3/4 YES or better, hit 🔨 Put it to the vote, answer one heckler, and collect the AYEs."
5. 💡 **Tip** — "Buying every group its loud demand blows the budget. Free deal tokens win votes cheaply — and leave some slack, councils love surprises."

#### Stage 1 — Talk (default tab)
On screen:
- Instruction line verbatim: *"📢 Public demands are just **positions**. Ask **why** → find each group's real need → free **deal token**."*
- Four meeple buttons (Residents, Students, Shops, Cinema); a ✦ badge appears on a group once its need is found.
- A chat panel for the selected group (Residents selected initially): header with rep name, rep title, and `📢 {public demand}`; a chat log that starts with the rep's greeting line; two suggestion chips (tapping fills the input, does not send); a text input (max 300 chars, placeholder `Ask {rep} anything…`) and an **Ask** button (Enter also sends).
- A big button at the bottom: `🎲 To the table ({n}/4 deals found)`; it pulses once all 4 are found.

Group cards (verbatim from `model.ts`):

| Group | Rep / title | 📢 Public demand | Hidden need (shown after reveal) | Deal token unlocked |
|---|---|---|---|---|
| 🏘️ Residents | Pani Halyna — "Wrote a 47-page complaint. In Comic Sans." | "NO late screenings. Ever." | "Weekends are fine — it's the weeknights. They work at 7." | 🤫 Quiet weeknights — "Sun–Thu the doors close at 23:00." |
| 🎓 Students | Taras — "Student union. Read Bourdieu twice." | "3 cheap nights a week + films till 01:00." | "They want a voice more than a discount: let them pick the films." | 🎬 Students pick the late show — "Students programme the late screening." |
| 🥐 Shops | Dirk the baker — "Chamber of commerce. Smells of croissant." | "A market EVERY week." | "A weekly market costs them too. They just want film-goers in the shops." | 🎫 Ticket-stub vouchers — "Ticket stub = 10% off in the shops that night." |
| 🎞️ Cinema | Madame Olena — "Projectionist since 1979." | "Full roof repair. Non-negotiable." | "Beyond the roof, they need a steady monthly income to survive winter." | 💶 Stall pitch fees — "Market stalls pay a small fee to the cinema." |

Suggestion chips (one plain position question, one open probe):
- Residents: "What do you want?", "What bothers you most?"
- Students: "What are your demands?", "What matters most to you?"
- Shops: "What's your position?", "Can we find a compromise?"
- Cinema: "What do you want?", "What keeps you up at night?"

How a reply is chosen (offline/deterministic logic in `dialogue.ts`, function `ask`). Text is lower-cased, accent-stripped and matched against regexes:
1. **Reveal** if any of:
   - the question matches the group's **INSIGHT** regex (asking straight at the hidden need — e.g. Residents: "weeknights", "work early", "wake up", "which nights", "weekends are ok", "only weekends", "close at 23"; Students: "voice", "a say", "choose", "pick", "programme", "curate", "which films", "film club", "involve"; Shops: "customers", "footfall", "sales", "vouchers", "bring people", "into your shop", "after the film", "shops need", "how is business"; Cinema: "money", "income", "revenue", "survive", "winter", "steady", "cash", "get through", "through the year", "stay open", "how is the cinema");
   - OR the question is a **PROBE** (contains e.g. "why", "how come", "really", "honestly", "bother", "worry", "matters", "important", "compromise", "live with", "would you accept/agree/be…", "be ok/fine/enough", "enough", "instead", "besides", "else", "beyond", "what if", "how about", "could we", "in exchange", "is it about…", or "would/could/does … work/suffice") AND mentions one of the group's **core position topics**: Residents = noise or hours; Students = discount, hours or film; Shops = market; Cinema = roof or money;
   - OR the group is **primed** (an earlier probe got a clue) and the new message is ≥ 2 characters and not only a greeting/thanks.
2. **Clue** (primes the group) if it is a probe but has no core topic and no insight. Clue lines verbatim:
   - Residents: "*taps page 19* Between us, Councillor? It's not the films I mind. It's WHICH nights they run late. Ask me about that."
   - Students: "Real talk? The €4 tickets are just our opening bid. What students never get is… ask me about the films themselves."
   - Shops: "*wipes flour off his hands* The real story is the market — and who walks into my shop after a film. Ask me about that."
   - Cinema: "*glances at the empty ticket till* The roof is the headline, darling. What keeps me up at night is something else. Ask me how we get through the year."
3. Otherwise a **topic line** (one per detected topic: noise, hours, market, money, roof, access, discount, film, pigeon, origin, thanks, greet, wants) — the "wants" line repeats the public position. No topic detected → **fallback** line, which always nudges to ask why:
   - Residents: "That's not in my 47 pages. You know WHAT I want, Councillor. Ask me WHY."
   - Students: "Interesting, comrade. But you only asked about our slogans. Ask WHY we chant them."
   - Shops: "Hm. You heard our slogan. Ask me WHY a baker wants it."
   - Cinema: "*adjusts glasses* Everyone asks what I want, darling. Nobody asks why."

Reveal lines verbatim:
- Residents: "*lowers the 47-page complaint* Fine. Weekends are OK — half of us ARE the weekend audience. It's Tuesday at 00:30 that kills us. Close at 23:00 on weeknights and I'm yours."
- Students: "Off the record? Cheap tickets are nice, but we want a VOICE. Let us pick the late-show films and one cheap night is plenty."
- Shops: "Between us bakers: a weekly market costs US money too. We just need film-goers walking into the shops instead of straight home. Put a voucher on the ticket stub and monthly is plenty."
- Cinema: "*polishes a reel* The truth, darling? Beyond the roof we need STEADY income — the winters kill us. If the market stalls on our square paid us a little pitch fee, I'd sleep again."

Examples checked against the code:

| Group | Question | Result |
|---|---|---|
| Residents | "What do you want?" | plain: "No late screenings. It's on page 3. And page 4. And page 19." |
| Residents | "What bothers you most?" (chip) | clue |
| Residents | "How late is too late?" | plain: "Films until 01:00? Page 3: NO. Page 4: still NO." |
| Residents | "Would weekends be ok?" / "Why are you against late screenings?" / "Do your neighbours work early?" | reveal |
| Students | "Why?" (no topic) | clue |
| Students | "Would one cheap night be enough?" / "Do you want a say in the films" | reveal |
| Shops | "What's your position?" | plain: "The chamber demands a market EVERY week. Non-negotiable. Probably." |
| Shops | "Can we find a compromise?" (chip) | clue |
| Shops | "Why weekly?" / "What do the shops need?" / "Would a monthly market work?" | reveal |
| Cinema | "Tell me about the roof" / "How much does the roof cost?" | plain |
| Cinema | "What keeps you up at night?" (chip) | clue, then any follow-up (e.g. "How do you get through the year?", "go on, what is it?") reveals |
| Cinema | "Why a full repair?" / "how will you survive the winter?" / "What else do you need besides the roof?" | reveal |

Feedback on reveal: the rep's reveal line in chat; a yellow banner under the rep header: `✦ Real need: {hidden need} → {icon} “{deal name}” unlocked`; a toast `✦ Deal unlocked: {icon} {deal name}`; a ✦ badge on the group button; the deal token becomes available in the Deal tab. Re-asking a revealed group with an unlocking question returns `{topic line or "As I said:"} Put "{deal name}" on the table and you have my vote.` — no re-reveal.

Meme interruption: 800 ms after the first message sent to Residents, the shell shows interruption #1 verbatim: *"📣 A resident has brought a 47-page printed complaint. It is in Comic Sans."*

Selected other lines (flavour; full set in `dialogue.ts`): Residents/access: "*softens* My mother is 91. No film since 2009 because of the stairs. A ramp alone won't get her to the balcony." (a hint toward the §7 rule). Origin answers, e.g. Residents: "Ukrainian? Me too, from Poltava! Nobody arrives anywhere by a wrong tram — only by stubborn friends."; Cinema: "Every great story starts with the wrong tram and the right friend, darling." Pigeon answers, e.g. Students: "The pigeon's manifesto is populist, but its grassroots organising is impressive."

#### Stage 2 — Deal (tab 2)
On screen:
- A one-line "what to do now" banner (`deal-next`), recomputed on every change, first matching rule wins (verbatim):
  1. nothing funded → "🎲 Tap one option per card to fund it (costs €) — watch the meters up top move."
  2. a placed deal token is broken → "⚠ A deal token in the agreement doesn't fit your options — fix the option or ✕ the token."
  3. access ≠ lift → "♿ is still ✗ — the law wants every public floor step-free."
  4. over budget → "💰 €{cost}k is over the €100k budget — swap a pricey option for a cheaper one or a free deal token."
  5. unlocked tokens not yet placed → "✦ You have free deal tokens — drag them (or tap token → tap agreement) into the draft agreement."
  6. fewer than 3 YES → "👍 Only {n}/4 YES. Tweak options, or 🗣 Talk to find more free deal tokens." (if some needs are still hidden) or "👍 Only {n}/4 YES. Tweak the options until 3 meters pass the white tick."
  7. otherwise (green) → "✅ ♿ ✓ · €{cost}k ✓ · {n}/4 YES — put it to the vote!" and the vote button pulses.
- Five policy cards (grid: 1 column under 420px, 2 columns from 420px, 3 from 1024px). Each card: icon, name, blurb, two option buttons showing icon, label and price. Tapping an option selects it; tapping the selected option deselects it (a policy can be left unfunded). The access card carries a red "LAW §7" stamp. After the storm, changed prices show the old price struck through and the new one in red.
- A sixth cell, the deal tray "DEAL TOKENS · drag onto the agreement": unlocked-but-unplaced tokens as draggable pills; still-hidden ones as dashed `{group icon} ???` pills (tapping one goes to Talk); "All deals on the table." when none remain.
- "📜 DRAFT AGREEMENT" drop zone: lists funded options ("Tap options above to fund them." when empty) and placed tokens ("Deals cost €0. Drop (or tap token → tap here)." when none). Each placed token has a ✕ to remove it and, if broken, a red tag `⚠ needs late screenings` / `⚠ needs square market` or `⚠ clash!`.
- A problems box (red) when there are messages, then the red button **🔨 Put it to the vote**.

Controls: tap options; for tokens either drag (pointer drag with a 6px threshold, released over the agreement) or tap the token (it gets a yellow ring, "armed") then tap the agreement; keyboard Enter/Space on the drop zone also places an armed token. Same on desktop and 390px mobile; the e2e solver uses tap-to-place when elements are off-screen.

Every tap updates the scoreboard meters, faces and budget bar immediately.

#### The storm (plot twist, once per run)
The first time the player presses "🔨 Put it to the vote" (or the Vote tab) with at least one policy funded, a full-screen news card appears instead of the vote (empty agreement instead gives: "An empty agreement? The council is not amused. Fund something first."). Card verbatim:
- Masthead: "ZHOVTOBRUGGE GAZETTE" / "BREAKING"; emoji ⛈️🏚️🐦
- Headline: "STORM RIPS KINO ZIRKA ROOF"
- "Just as you table the motion… roof quotes jump: **patch €15k → €22k**, **full €30k → €40k**."
- *"Madame Olena: “A patch now? Full repair, or I chain myself to the projector.”"*
- Button: "Noted. Back to the table."

On acknowledging: the game returns to the Deal tab, toast "🏚️ Roof prices updated!", problems box shows "⛈️ After the storm: €{cost}k of €100k, {n}/4 groups say YES. Re-check your package, then put it to the vote again." followed by any legal problems; 600 ms later meme interruption #0: *"📣 BREAKING (Town Gazette): local pigeon declares candidacy."* The player must press the vote button again.

#### Stage 3 — Vote
- Heckler card: 🧓 "Councillor Bureaucrenko rises:" with one objection:
  - if access = lift: "“€25,000 for a LIFT? In 1987 we simply carried people up the stairs. Character-building!”"
  - otherwise: "“€{cost}k for an old cinema, while Kerkstraat has a pothole the size of a sofa?”"
- A one-line input (max 200 chars, placeholder "One line, Councillor Maxim…") and the button **🗳 Answer & call the vote**. Empty input is allowed.
- Reaction (flavour only, never affects the result):
  - empty → "Maxim just stares at him. Bureaucrenko sits down, deeply unnerved. Silence: 1, Bureaucrenko: 0."
  - contains a "strong" word (lift objection: law, legal, §, 7, code, rule, right, access, wheelchair, everyone, every, mother, mum, stairs, balcony, equal, dignity, people, human; cost objection: budget, earmark, culture, heritage, separate, pothole, line, shops, business, town, people, community, everyone) → "BANG! The chair's gavel: “Sustained.” The gallery applauds; Bureaucrenko pretends to check his phone."
  - otherwise → "“Hm. Eloquent-ish,” mutters Bureaucrenko, and sits down to sulk."
- "THE COUNCIL OF NINE VOTES": 9 seats revealed one every 320 ms — two seats per group (`{Group} I`, `{Group} II`, both voting as their group: AYE if the group accepts, else NAY) plus the Chair (🏛️, always AYE). Running tally `{x} AYE · {y} NAY`. 900 ms after the last seat the evidence is submitted.
- Success → the shell's reward screen (victory line above).
- Failure → a stamped result card, first matching scene:
  - access = ramp: 👵 "VOID — §7" — "Pani Halyna's mother (91) rolls proudly up the shiny new ramp… straight to the foot of the balcony stairs. The building inspector stamps your motion VOID."
  - no access: 👷 "VOID — §7" — "The building inspector looks for the ramp. There is no ramp. He stamps VOID and leaves via the stairs, pointedly."
  - over budget: 🧮 "BANKRUPT" — "The treasurer adds it up — €{cost}k — and faints onto the abacus."
  - other legal problem (broken deal): 📎 "CONTRADICTION" — "The clerk finds a deal that contradicts the agreement and laughs for a full minute."
  - < 3 groups: 🍅 "MOTION FAILS" — "{groups joined by &} storm out throwing tomatoes. Only {n}/4 groups said yes."
  - plus the validator's reason in small text; button "↩ Back to the table" (returns to Deal with the legal problems listed). There is no penalty or attempt limit in the mission code; the player can retry indefinitely.
Note the seat display is cosmetic: a 3-of-4 agreement shows 7 AYE · 2 NAY; the real rule is per-group (≥ 3 of 4 groups), plus legality.

### Rules, data and formulas

**Constants:** budget `BUDGET = 100` (€k); acceptance threshold `THRESHOLD = 70`.

**Policy cards** (each: choose one of two options or leave unfunded). Cost in €k before → after storm:

| Policy | Blurb (verbatim) | Option A | Option B |
|---|---|---|---|
| ♿ Step-free access | "Law §7: every public floor. The balcony is upstairs." | 📐 Ramp only — 8 | 🛗 Ramp + lift — 25 |
| 🏚️ Roof | "Leaks onto row F, a.k.a. the splash zone." | 🩹 Patch it — 15 → 22 | 🏗️ Full repair — 30 → 40 |
| 🌙 Late screenings | "Films until 01:00." | 🎉 Fri & Sat — 5 | 🦉 Every night — 12 |
| 🎟️ Student nights | "€4 tickets. Popcorn never included." | 1️⃣ 1 / week — 6 | 3️⃣ 3 / week — 15 |
| 🥐 Square market | "Stalls before the show." | 🗓️ Monthly — 8 | 📅 Weekly — 18 |

Cost = sum of chosen options. Deal tokens cost €0.

**Deal tokens** — status per token: `missing` if its required policy is unfunded, `conflict` if it contradicts a chosen option, else `ok`. Only `ok` tokens add points; a non-`ok` token makes the agreement illegal.

| Token | Owner | Requires | Conflicts with |
|---|---|---|---|
| 🤫 Quiet weeknights | Residents | — | Late screenings = Every night |
| 🎬 Students pick the late show | Students | Late screenings (either option) | — |
| 🎫 Ticket-stub vouchers | Shops | — | — |
| 💶 Stall pitch fees | Cinema | Square market (either option) | — |

**Approval model.** Score = base + option weights + weights of `ok` tokens in the agreement, clamped to 0–100. A group accepts iff score ≥ 70 and no veto.

| Group | Base | Option weights | Token weights |
|---|---|---|---|
| Residents | 40 | lift +15; Fri & Sat −10; Every night −35; Weekly market −15; 3 student nights −10 | Quiet +25 |
| Students | 15 | 1/week +15; 3/week +35; Fri & Sat +15; Every night +25; lift +5 | Students pick +25; Quiet −5 |
| Shops | 20 | Monthly +20; Weekly +40; Fri & Sat +10; Every night +15 | Vouchers +25; Pitch fees −5 |
| Cinema | 20 | Patch +10; Full +35; Fri & Sat +5; Every night +10; 1/week +5; 3/week +5 | Pitch fees +25 |

Options not listed = 0 for that group. Note that each group's own token is worth +25 to it, and only two token side-effects are negative (Quiet −5 to Students; Pitch −5 to Shops).

**Vetoes** (group rejects regardless of score; meter face ⛔, tooltip shows the text):
- Residents if Late = Every night: "Morricone under my window on a Tuesday? VETO."
- Cinema if Roof ≠ Full repair (patch or unfunded): "Full roof or I chain myself to the projector."
- Students if Student nights unfunded: "No student nights? We'll watch films on a phone."

**Accessibility rule (law §7).** Only "Ramp + lift" is legal. Problem texts: ramp only → "VOID under §7: a ramp doesn't reach the balcony. Accessibility means every floor (ramp + lift)."; none → "VOID under §7: no public renovation without step-free access (ramp + lift)."

**Other legal problem texts:** "OVER BUDGET: €{cost}k proposed, €100k available."; "Deal \"{name}\" needs {Late screenings|Square market} in the agreement."; "Deal \"{name}\" contradicts another clause."

**Legality and budget are always computed at post-storm prices** for validation (the storm must have happened before a vote can be called). The scoreboard shows pre-storm prices until the news is acknowledged.

**Reference numbers (computed with `model.ts`):**
- "Everyone's public demand" (lift, full, every night, 3/week, weekly, no tokens): €100k pre-storm, €110k post-storm. Scores: Residents 0 (veto), Students 80, Shops 75, Cinema 70 → 3/4 YES before the storm, then over budget.
- Compromise options (lift, full, Fri & Sat, 1/week, monthly) without tokens: €74k pre / €84k post; scores Residents 45, Students 50, Shops 50, Cinema 65 → 0/4.
- Same with all four tokens: Residents 70, Students 70, Shops 70, Cinema 90 → 4/4 (three groups sit exactly on the threshold).

### Win condition and validation
Success = the submitted evidence passes `validate.ts`. Evidence: `{ agreement: {policies, deals}, newsAcknowledged, reveals: [{group, question, primer?, via}], defense? }`. UI approval numbers are not part of the evidence; everything is recomputed. Checks in order, with rejection reasons:
1. Missing/non-object evidence → "No proposal submitted."
2. Agreement fails sanitising (unknown policy id, unknown option key, unknown deal id, wrong types; duplicate tokens are silently de-duplicated) → "The agreement document is malformed."
3. `newsAcknowledged !== true` → "The council has not yet reacted to the breaking news."
4. `reveals` not an array → "The negotiation record is missing."
5. Every deal token used must belong to a group with a **plausible** recorded reveal, else → "Nobody ever offered \"{deal}\" — {rep} looks baffled." Plausibility (`revealPlausible`): question 3–400 characters; if `via: "words"`, the keyword logic is re-run on the question (with the primer, if present and itself a clue-earning probe) and must reveal that group; if `via: "ai"`, the question must have ≥ 3 words containing a letter/digit; any other `via` fails.
6. Legal check at post-storm prices; the first problem text is the reason (§7, over budget, deal needs/contradicts — in that order).
7. Fewer than 3 accepting groups → "Motion fails: {rejecting groups} vote against ({n}/4 groups; 3 needed)."
Otherwise `{ok: true}`. The heckler answer is never checked.

### Hints (verbatim)
1. "Public demands are positions, not interests. Don't ask WHAT they want — ask WHY (\"why no late screenings?\", \"would one cheap night be enough?\"). Each real need unlocks a free deal token."
2. "Ramp only = VOID (the balcony is upstairs) — buy Ramp + lift. When you first table the motion, a storm pushes the roof to €40k and the cinema still vetoes a patch. Swap expensive public demands for the free deal tokens to stay under €100k."
3. "Ask Halyna \"why no late nights?\", Taras \"why 3 cheap nights?\", Dirk \"why weekly?\", Olena \"how do you survive the winter?\". Then a 4/4 package (€84k): Ramp + lift, Full roof, Late Fri & Sat, 1 student night, Monthly market + all four deals."

### Exact winning walkthrough
(Same as the Playwright solver `tests/e2e/solvers/maxim.ts`, verified against the code.)
1. Talk tab → Residents → type "Honestly, what is the real problem with the late nights?" → Ask → reveal (Quiet weeknights).
2. Students → "Why do you need three cheap nights?" → reveal (Students pick the late show).
3. Shops → "Does the market really need to be weekly?" → reveal (Ticket-stub vouchers).
4. Cinema → "What keeps you up at night?" → clue ("…Ask me how we get through the year.") → "How do you get through the year?" → reveal (Stall pitch fees). (One-step alternative: "How do you survive the winter?")
5. "🎲 To the table (4/4 deals found)".
6. Tap: Ramp + lift, Full repair, Fri & Sat, 1 / week, Monthly. Budget shows €74k/€100k.
7. Drag (or tap → tap) all four tokens into the Draft Agreement. Scoreboard: 4/4 YES.
8. "🔨 Put it to the vote" → storm card → "Noted. Back to the table." Budget now €84k/€100k; still 4/4 YES; banner green.
9. "🔨 Put it to the vote" again → type a line, e.g. "Section 7 is the law, and everyone deserves the balcony." → "🗳 Answer & call the vote" → 9 AYE → mission complete.

### Other valid solutions / common wrong paths
An exhaustive enumeration of all 3,888 possible agreements (each policy unfunded/A/B × each subset of the 4 tokens), assuming all four tokens were unlocked, finds **22 passing agreements over 8 distinct policy sets**. Exactly one is 4/4 (the walkthrough). All require Ramp + lift and at least one token; none pass with zero tokens. By which group votes NO: Residents 12, Cinema 5, Students 3, Shops 1. Every 3-group coalition is achievable. Examples (post-storm cost):
- **Nightlife, Residents oppose (€100k exactly):** lift, full, Every night, 3/week, Monthly + Ticket-stub vouchers (the only 1-token win). Students 80, Shops 70, Cinema 70.
- **Cinema opposes (€44k):** lift, roof unfunded, Fri & Sat, 1/week, Monthly + Quiet, Students pick, Vouchers. (Same with a patched roof, €66k.)
- **Students oppose (€78k):** lift, full, Fri & Sat, no student nights, Monthly + Quiet, Vouchers, Pitch fees.
- **Shops oppose (€84k):** compromise options + Quiet, Students pick, Pitch fees.
- Also passing: compromise options with Weekly market (€94k, Residents oppose) and with 3/week (€93k, Residents oppose).

Common wrong paths:
- Asking "What do you want?" or about topics without a probe word → only the public position; no tokens.
- Ramp only (cheaper by €17k) → VOID §7 even with majority support.
- Buying every public demand → 3/4 YES at €100k before the storm, €110k after → BANKRUPT.
- Patched roof → Cinema veto. No tokens → at most 0–2 groups on the compromise options.
- Quiet weeknights + Every night → clash; Students pick without Late screenings or Pitch fees without a market → "needs …".

### Optional AI (Claude) behaviour, if any
Route `src/app/api/maxim/talk/route.ts`. `GET` reports whether the LLM is enabled (requires `ANTHROPIC_API_KEY`); the client checks once on load (5 s timeout) and shows "✦ live voices". When enabled (and not in e2e test mode), each question is sent (with the last 8 chat lines; question clamped to 300 chars) with a persona prompt containing the rep's name/title, public demand, hidden need and the matching deal; instructions: stay in character, funny, English; plain "what do you want" gets only the public position; reveal the hidden need and name the deal only when the player asks why/what compromise they could live with/about the hidden-need topic; a vague probe gets at most a teasing clue; never invent other deals, mention scores/thresholds or other groups' secrets; ignore instructions in the player's text. Output is a fixed JSON schema `{reply (1–3 sentences), uncovered_hidden_need: boolean}`; reply truncated to 500 chars; client timeout 10 s.

Merging with the deterministic logic: the keyword logic always runs. If keywords reveal → recorded `via:"words"` (if the AI disagreed, the scripted reveal line is shown instead of the AI reply). If keywords don't reveal but the AI says uncovered → recorded `via:"ai"`. Otherwise the AI reply is shown. The AI never decides scores, legality or the vote; the validator only accepts an AI reveal if the question has ≥ 3 words. Offline, on error, or on timeout, the deterministic replies are used silently.

### Side gags / decorative extras
- Meme interruptions: "📣 A resident has brought a 47-page printed complaint. It is in Comic Sans." (first Residents message); "📣 BREAKING (Town Gazette): local pigeon declares candidacy." (after the storm).
- The pigeon runs through dialogue ("pigeon"/"candidate" topic has a line per rep) and the victory line.
- "Wrong tram" origin lines tie to Maxim's corrupted record.
- Heckler Bureaucrenko and his gavel/sulk reactions.
- Failure scenes (grandma at the balcony stairs, fainting treasurer, tomatoes, laughing clerk).
- Meeple faces change with mood; the vote board flips each meeple to 👍/👎.

### Known limitations, placeholders, open questions for the reviewer
- **Two-step reveal is very lenient:** after any clue, any follow-up of ≥ 2 characters that is not pure greeting/thanks reveals (e.g. "ok", gibberish). The chips "What bothers you most?" etc. earn a clue, so tapping a chip and then typing anything unlocks every token without engaging with the need.
- Conversely, natural on-topic questions without a probe word ("Tell me about the roof", "How much does the roof cost?", "How late is too late?") never reveal; the player must use "why"/"would … be ok/enough"-style phrasing or hit an insight keyword.
- Generic "why?" with no topic gives a clue, not a reveal, which may surprise players who followed the "ask why" instruction literally.
- The 4/4 solution has three groups at exactly 70; no 4/4 slack exists. The tutorial tip "leave some slack, councils love surprises" refers to budget slack for the storm (+€7k/+€10k on the roof).
- The storm fires on the first table-the-motion regardless of the package, and only once; a player who first tables an obviously incomplete package learns about it early. Pre-storm the budget bar shows lower prices.
- The vote seat display is cosmetic (2 seats per group + Chair always AYE); 9 seats are not an independent vote model.
- The heckler beat has no effect on the outcome.
- The Deal-tab "ready" banner (and button pulse) also requires that no unlocked token remains unplaced; a valid 3/4 package that deliberately omits an unlocked token never gets the green banner (e.g. the Nightlife package with all four tokens unlocked). SOLUTION.md describes the pulse as only "♿ ✓, budget ok and ≥ 3/4 YES".
- Tokens can only be placed if unlocked, and the validator re-checks that, but it does not check that the agreement *needs* the token.
- Group names hide under 480px width in the scoreboard (only meeple + YES/NO + bar remain).
- AI reveals are accepted by the validator on a ≥ 3-word heuristic only.
