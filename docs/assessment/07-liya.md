## 6. The Keeper of Memories — Liya (`liya`)

**Who this is for.** Liya, the subject's sister. Profile from `src/content/friends.ts`: identity theme "Constant support, long shared history, family and belonging." Dossier: "Clearance: FAMILY (permanent). English tutor, traveller, dog diplomat." The appreciation text thanks her for being there "my whole life". The game combines the three dossier traits: an apartment with a dog (dog diplomat), a «Что? Где? Когда?» (ЧГК, the Russian-language TV quiz "What? Where? When?") round table whose questions are all about English words and etymology (English tutor), and four travel postcards that must be placed on a map and in time (traveller). It ends with a letter written in Liya's voice to her brother (placeholder text).

**Concept in one paragraph.** "ARCHIVE BREACH: four memories have escaped into an apartment. A dog has been deployed." The player explores a top-down floor plan of a flat, guided by the dog Biscuit (placeholder name), to find four envelopes. Each found envelope goes onto a ЧГК round table with six sectors (4 envelopes + Чёрный ящик "black box" + Блиц "blitz"); a spinning top picks which sector is played. Correctly answered envelopes release postcards with no city name, only a postmark with coordinates; these are pinned on a stylised map of Europe (which also fills a "passport" with stamps). The four related photos then have to be ordered chronologically from partially smudged EXIF timestamps restored by ticket stubs. Finally the dog leads to an old suitcase with a letter, and the player "seals the memory archive". Visual identity: warm paper/scrapbook look (paper texture, terracotta `#c8553d`, teal `#2a7f7f`, ink `#3b2a1a`), handwriting and typewriter fonts; the round table uses a dark felt-blue (`#1f2a44`) and gold (`#e0b85a`) TV-studio palette with Russian ЧГК terminology (знатоки = experts, телезрители = viewers, волчок = spinning top, гонг, «Время! Ответ!»).

Shell intro: title "The Keeper of Memories", "Assigned to: Liya", damaged-record line "RECORD DAMAGED: AI believes the Subject was raised by a very supportive houseplant.", opening-video fallback text "ARCHIVE BREACH: four memories have escaped into an apartment. A dog has been deployed.", tagline "The apartment hides four memories. The dog knows where.", button "BEGIN MISSION ▶".

**Target time / difficulty.** SOLUTION.md estimates expert ≈ 6–7 min, helper ≈ 8–9 min. Breakdown: finding 4 envelopes ≈ 1 min (they are in fixed spots and the dog points to each); round table: 6 spins × (≈2.5 s spin + 0.9 s intro card) plus answering — envelope questions have up to 70 s each, blitz up to 3 × 20 s; atlas ≈ 1 min; timeline ≈ 30–60 s. The difficulty is concentrated in the ЧГК questions (English etymology / wordplay, written in English with some Russian/Italian/Greek words). "Aha" moments: each envelope question's internal logic (e.g. "an ekename" → "a nickname"); the black box riddle (sock) being answered by physically finding an object in the flat; noticing the smudged EXIF part is restored by the ticket stub.

### Player flow, step by step

**Persistent chrome.**
- Header: "Что? Где? Когда? · memory archive Nº LIYA-0001" and "The Keeper of Memories". For organizers only (when `IS_DEMO_CONTENT` is true): badge "DEMO memories — edit src/missions/liya/content.ts".
- Objective box: a 5-stage indicator "🐾 Envelopes › 🦉 Round table › 🗺️ Postcards › 📷 Photos › 💌 Letter" with "n/5" (done stages show ✓; on phones only the current stage label is shown) and a one-line instruction, plus a "Go →" button when the instruction belongs to another tab. Instruction texts (verbatim, chosen in this priority):
  - During the black-box hunt: "Чёрный ящик: tap furniture in the flat to pick up the hidden object, then “Put it in the box”."
  - At the very start: "Tap Biscuit 🐕 and follow the paw prints to the envelopes — or spin the top right away."
  - Table not finished, sectors available: "Spin the top 🌀 — the arrow picks the question. (n envelope(s) still hidden in the flat.)"
  - Table not finished, nothing available: "Every sector on the table is played — follow Biscuit's paw prints to the next envelope."
  - Then: "Pin every won postcard on the map where its postmark says." → "Hang the photos oldest → newest (the ticket stubs restore the smudged dates)." → "Biscuit is sitting on the old suitcase in the bedroom — open it."
- Three tabs: "🦉 Flat & table" (badge "experts : viewers"), "🗺️ Atlas" (badge "n/4 🛂"; "🔒 locked" until at least one postcard has been won), "📷 Timeline" (badge ✓ / 🔒; locked until all four postcards are pinned correctly).
- Toast messages appear top-centre for 3.5 s.
- Layout: desktop = flat plan on the left, scoreboard + round table in a 360 px column on the right; phone (390 px) = stacked. Question cards are modal (bottom sheet on phones).

#### Stage 1 — The flat (🦉 tab, left side)

Top-down SVG floor plan (400×300 units) with five rooms and 16 tappable furniture spots (dashed outline until searched, then ✓; found envelope spots show 📩, later ✉️). The dog 🐕 "Biscuit" sits in the room of the next unfound envelope (fixed order Nº1→Nº4), and a trail of paw prints leads there from the last place an envelope was found (initially from the front door "▲ door").

| Room | Spot (label, icon) | Result when tapped | Item picked up during the black-box hunt |
|---|---|---|---|
| Living room | Bookshelf 📚 | **Envelope Nº1** | a dictionary nobody returned |
| Living room | Sofa cushions 🛋️ | "Three coins, a hair tie and a 2014 bus ticket. Not a memory — just archaeology." | a 2014 bus ticket |
| Living room | TV stand 📺 | "A remote with no batteries. A classic of the genre." | a remote with no batteries |
| Kitchen | Cutlery drawer 🍴 | **Envelope Nº2** | a teaspoon |
| Kitchen | Dog-food cupboard 🥫 | "Biscuit stares at you with enormous hope. It is just dog food. Biscuit disagrees." | a tin of dog food |
| Kitchen | Fridge magnets 🧲 | "Magnets from places you haven't been yet. Noted for future trips." | a fridge magnet |
| Kitchen | Kitchen table 🍵 | "Half a cup of cold tea and a marked essay: ‘Very good, but watch your apostrophes.’" | a cup of cold tea |
| Hallway | Under the rug 🧶 | **Envelope Nº3** | a muddy tennis ball |
| Hallway | Coat rack 🧥 | "Seven scarves for one neck. A tutor's travel kit, clearly." | one of seven scarves |
| Hallway | Shoe cabinet 👟 | "A single sock. The dog has strong feelings about this sock." (first time: meme interrupt "📣 The dog has found a sock. The sock is not a clue. The dog disagrees.") | **a lonely sock** (black-box answer) |
| Balcony | Dog bed 🐶 | **Envelope Nº4** | a chewed squeaky toy |
| Balcony | Plant pot 🪴 | "A very supportive houseplant. It did NOT raise the Subject, despite what the AI believes." | a very supportive houseplant |
| Balcony | Deck chair 🪑 | "Sunglasses and a paperback with a postcard as a bookmark — blank. Teasing." | sunglasses |
| Bedroom | Old suitcase 🧳 | Locked: "🧳 The old suitcase is locked. A luggage tag reads: “Finish the game and put the memories back in order.”" / Unlocked: opens the final letter | a bundle of luggage tags |
| Bedroom | Under the bed 🛏️ | "Dust, a lost earring and a vocabulary flash card: ‘SERENDIPITY’." | a lost earring |
| Bedroom | Bedside drawer 🗄️ | "Hand cream, a passport-sized photo and an alarm set for 05:40. Airport energy." | a tube of hand cream |

Messages: decoys show "🔍 <Label>: <text>"; an envelope spot shows "📩 Hidden in the <label>: Envelope NºN! It goes straight onto the round table." (a second visit: "📭 The <label> is empty now — that envelope is already on the round table."). During the black-box hunt every message is followed by " You pick up <item> for the black box."

Tapping the dog: "🐾 Biscuit trots off towards the <room> and sniffs hard: <smell>." Smells: Nº1 "old paper, dust jackets and a dictionary nobody returned"; Nº2 "forks, spoons… and a faint whiff of stamp glue"; Nº3 "wool, muddy paws… and something flat and papery underneath"; Nº4 "…itself. Obviously. But also an envelope, under the blanket"; suitcase "luggage tags, airport air and something written by hand". When all envelopes are found: "🐕 Biscuit has found every envelope and is lying under the round table, waiting for the top to spin." (or, after the table: "… lying on the atlas. Pin every postcard on the map." / "… staring at the photo timeline. Put the photos in order first.").

Envelopes can be found in any order; the dog is optional guidance.

#### Stage 2 — The round table (🦉 tab, right side)

- Scoreboard: "ЗНАТОКИ 🦉 n" | "game to 6 / Що? Де? Коли?" | "📺 ТЕЛЕЗРИТЕЛИ n".
- Round table (SVG) with six sectors, clockwise from the top: Nº1 ✉️, Nº2 ✉️, ⬛ Чёрный ящик, Nº3 ✉️, Nº4 ✉️, ⚡ Блиц. Envelope sectors are empty (🐾, dashed) until that envelope is found in the flat; played sectors show 🦉 (experts' point, teal) or 📺 (viewers' point, terracotta).
- Spin: button "🌀 Spin the top (or flick it)" (shows "🌀 Волчок крутится…" while spinning), or drag-and-release the table to flick the top. Disabled while a question is in play, when the game is over, or when no sector is available.
- Arrow rule: if the arrow stops on an empty or already-played sector, it creeps clockwise to the next playable one, with toast "That sector is already played or still empty — by the rules, the arrow moves on clockwise."
- After the stop, a ritual card for 0.9 s: "Внимание, вопрос!" ("one minute of discussion"), "Внимание, чёрный ящик!" ("one minute to find it") or "Внимание, блиц!" ("three questions · 20 seconds each · all or nothing"), with a gong sound.
- Status line under the table: "Spin the top: the arrow picks the next envelope." / "A question is in play." / "Every sector on the table is played — follow Biscuit to the next envelope." / at the end "Игра окончена! Знатоки e : v Телезрители." or "🦉✨ 6 : 0 — Хрустальная сова! The crystal owl is yours." (with a large animated 🦉) and a button "Postcards won → open the atlas 🗺️".

**Envelope question card.** Header "ВНИМАНИЕ, ВОПРОС!" + "✉️ NºN · <theme>" + clock + ✕ (minimises the card to a bottom banner with a "Question" button and the clock). Rule line (verbatim): "⏱ 1 minute to argue. At the gong: «Время! Ответ!» — 10 s for one final answer. Your FIRST answer decides the point." Question text, answer field "Your team's answer…", button "Answer".
- Clock: gold bar draining over 60 s (red in the last 10 s of the minute), then a gong and the line "🔔 Время! Ответ! — type your final answer now." with a 10 s countdown "ОТВЕТ! n" (button label becomes "Ответ!"); at 0: "🔔 ГОНГ", answer box locked ("🔔 Time is up").
- Correct first answer: "🦉 Взятие! A point to the знатоки." + "Правильный ответ: <answer>" + the comment (italics) + "✉️ The envelope opens — a postcard with no city, only a postmark. It waits for you in the 🗺️ Atlas." Button "Back to the table →" (or, after the last sector, "Game over → pin the postcards 🗺️", which switches to the Atlas).
- Wrong first answer: viewers get the point; toast "📺 Неверно! A viewer from <town> wins a book. Keep arguing — its postcard is still in play." (towns rotate: Zhytomyr, Novosibirsk, Lviv, Haifa, Tbilisi, Kharkiv, Riga). The first viewers' point in the run also triggers the meme "📣 GRAMMAR POLICE: someone wrote 'could of'. An English tutor has been alerted." (1.4 s later).
- Time-out: "🔔 ГОНГ! No answer — the point goes to a viewer from <town>. Crack it anyway for its postcard."
- After the viewers' point the sector stays open with no clock (rule line "Point decided. No clock now — crack it to win what's inside.", badge "📺 The point went to the viewers. The sector stays on the table until you crack it — for its postcard, not for points."); unlimited further answers; each further wrong answer toasts "Not that either. Read the 🦉 nudge under the question." A later correct answer shows "✅ Right — though the viewers keep their point." and releases the postcard.
- The 🦉 nudge line appears after any wrong answer in this card, or always when the player has revealed hint 2; with hint 3 it also shows the masked answer (first letter of each word + underscores, e.g. "J______ a__ j______").

**Чёрный ящик card.** Header "ВНИМАНИЕ, ВОПРОС!", "⬛ Чёрный ящик", same 60 + 10 s clock and rule line, a big ⬛, the text (verbatim): "Внимание, чёрный ящик! In English you pull them up when it is time to try harder. Puppeteers slip a hand inside one. Washing machines are said to eat exactly one of every pair. One of them is hiding in this flat — find it and bring it to the table." Button "🔍 Search the flat" minimises the card; the bottom banner shows "⬛ Чёрный ящик · <clock>" and "in hand: <item>" (or "nothing yet — tap furniture"). Tapping any furniture picks up its item (replacing the previous one). "⬛ Put it in the box" (banner) or "⬛ Put <item> in the box" (card) submits. Wrong: toast "⬛ The box opens: <item>. The studio laughs; the viewers take the point. Try another object!" (after the point is decided: without "; the viewers take the point"). Correct (sock from the shoe cabinet): result "Правильный ответ: A sock" + comment "“Pull your socks up”, sock puppets, the washing-machine sock tax. And Biscuit had been guarding it all along." Nudge: "Pairs, puppets, laundry… where in a flat do things that come in pairs and go on feet live?" (After the gong, the "Время! Ответ!" line reads "put your object in the box".)

**Блиц card (strict).** Header "БЛИЦ · all 3 or nothing" + "⚡ Блиц · k/3", 20 s clock per question (no grace period), a 3-segment progress bar. Rule line (verbatim): "⚡ Блиц: 3 questions · 20 s each · ONE answer each. All three right → point to the знатоки. One miss or the gong → the blitz goes to the телезрители, and it's over." Answer field placeholder "One answer — make it count!". Each correct answer moves to the next question with a fresh 20 s. Any wrong answer or time-out ends the blitz: toast "📺 Неверно! The blitz is lost — all three or nothing." or "🔔 ГОНГ! Time's up — the blitz goes to the viewers."; result heading "📺 Блиц проигран! The viewers take the point." with a review list (✅ / ❌ with "(you: “…”)" / 🔔 / · per question, each with the correct answer) and comment "ЧГК blitz rules: all three or nothing. Next game, the blitz draws three new ones." Win: "⚡🦉 Блиц взят! Three for three." comment "Three for three in twenty-second bursts. The tutor approves." A lost blitz is closed permanently (no retry) and does not block completion.

When the sixth sector closes, the result card adds "Игра окончена! Знатоки e : v Телезрители." or "🦉✨ 6 : 0 — Хрустальная сова! The crystal owl is yours."

#### Stage 3 — Atlas (🗺️ tab)

- Left: a row of postage stamps (one per won postcard, ✅ when pinned), the selected postcard (starts on its back; "tap to flip ↻"), and an instruction: "Read the postmark and the landmark clue (tap the card to flip it), then **tap that spot on the map**." / "✓ <City> is pinned and stamped. Pick the next postcard." While postcards are still sealed: "n postcard(s) still sealed — win their envelopes at the round table." When all pinned: button "Passport full → rebuild the photo timeline 📷".
  - Postcard front: big emoji, "Greetings from" and "▒▒▒▒▒▒" (city revealed after a correct pin).
  - Postcard back: handwritten message, a round postmark with the coordinates (e.g. "38.72°N / 9.14°W / ★ POSTED ★"), the stamp, "Landmark: <clue>" and the riddle in quotes.
- Right: a stylised equirectangular map of Europe/North Africa (hand-drawn coastlines, Baltic cut out, no city names or country borders), dashed graticule every 5° labelled "…°W/°E" and "…°N", compass. Bounds for the demo content: 14°W–31°E, 35°N–61°N. Tap anywhere to pin the selected postcard.
  - Correct (within 2.4°): pin turns the postcard's colour with ✓ and the city name; toast "🛂 Stamp! <City>, <Country>."; the next unpinned postcard is auto-selected; the passport gets a stamp ("<emoji> CITY / Country / ★ ADMITTED ★").
  - Wrong: dark-red "?" pin at the tap; toast "✗ <lat>°N <lon>°E — nowhere near the postmark. Read the coordinates again." Can be re-pinned any number of times; a correct pin is final ("That postcard is already pinned. Pick another one.").
- Below the map: "PASSPORT · MEMORY ARCHIVE · Nº LIYA-0001" with four stamp slots.
- The atlas can be used as soon as the first postcard is won (before the table is finished).

#### Stage 4 — Photo timeline (📷 tab)

Line "The camera dates got wet — each ticket stub holds the missing part." Four polaroids in a row (2×2 on phones), labelled "#1 oldest" … "#4 newest", each with the photo (or an illustrated fallback with seasonal sky and the emoji), its title and city, a dark "EXIF·DateTimeOriginal" box with a partly smudged timestamp (▒), and a ticket stub "🎟️ …" that contains the missing part in another format. Buttons "◀ earlier" / "later ▶" move a photo one slot. "📎 Pin the timeline to the archive" checks:
- Wrong: toast "The dates don't line up. Restore each smudged timestamp from its ticket stub, then sort oldest → newest." (unlimited retries).
- Right: EXIF boxes show full dates; "✓ The story is back in order. Something in the bedroom just clicked open…"; toast "🐾 Biscuit sprints to the bedroom. Follow the paw prints!" (or, if the table is not finished, "📎 Timeline pinned! Finish the round table, then the suitcase opens."). Button "Follow Biscuit to the bedroom 🐾" (or "Back to the round table 🦉").

#### Stage 5 — Final letter

With table finished and timeline pinned, the dog moves to the bedroom, the suitcase outline pulses, and a button "🧳 Open the old suitcase" appears under the plan. Opening: note "🧳 The suitcase clicks open. Under the luggage tags: a letter, in very familiar handwriting." and a letter overlay "FOUND IN THE OLD SUITCASE · e : v" with the four stamps, then (placeholder text, verbatim):

> Dear brother,
> If you are reading this, you found every postcard, pinned every place and put our story back in the right order. I am not surprised — I have watched you figure things out your whole life.
> I have been there for all of it: the small days and the big ones, the trips and the mistakes, the moments you needed help and the moments you only needed someone to sit next to you. That is not going to change.
> Wherever you go next, you can always send me a postcard. I will always write back.
> With love, always —
> Liya
> P.S. Biscuit helped. Biscuit wants it on record that Biscuit helped.

Buttons "Fold the letter" and "💌 Seal the memory archive" (submits; a rejection reason is shown in red under the letter). Success → reward screen with victory line "All memories restored. The dog receives an honorary passport stamp." (no `rewardClue`).

### Rules, data and formulas

**Round table (`chgk.ts`).**
- Sectors (index, clockwise from top, 60° each): 0 Nº1 (env1), 1 Nº2 (env2), 2 Чёрный ящик, 3 Nº3 (env3), 4 Nº4 (env4), 5 Блиц. `WIN_SCORE = 6`.
- Available sectors = not yet landed on, and (for envelopes) already found in the flat. Чёрный ящик and Блиц are always available until played. With no envelopes found, only those two are available.
- Pointed sector = floor((angle mod 360 + 30) / 60) mod 6; if not available, the next available clockwise is played.
- Spin physics: ω(t) = ω0·e^(−t/τ), τ = 0.6 s; stops when ω < 18°/s; duration = τ·ln(|ω0|/18); travel = τ·(ω0 − 18). Button spin ω0 = 900–1600°/s (≈2.3–2.7 s, 530–950° of travel). Flick: angular speed over the last 8 pointer samples; below 150°/s the top springs back (no spin); otherwise clamped to 600–2000°/s.
- **Чёрный ящик guarantee:** if the box has not been landed on after 2 spins, the 3rd spin's launch speed is adjusted (`steerOmega`) so the top comes to rest inside the box sector (random offset ±18° from its centre); the correction is the shortest angular difference (≤180°) divided by τ, plus or minus one full turn if needed to keep speed within 600–2400°/s and the same direction. Hence the box is always played exactly once and within the first three spins. In `?e2e=1` the arrow is set directly.
- Scoring: each sector gives one point, either to знатоки (solved with no prior wrong answer/time-out) or to телезрители (a wrong first answer, the gong, a wrong object in the box, or a lost blitz). Score is cosmetic; 6 : 0 shows the crystal owl.
- Closed sectors: envelopes and box close only when solved; the blitz closes when won or lost. The game is over when all six are closed.
- Timers: envelopes/box 60 s + 10 s grace (70 s total) from when the card opens (timer keeps running while minimised); blitz 20 s per question. Under `?e2e=1` no clock runs.

**Question draws (`puzzles.ts`).** When the top lands on an envelope, one question of its theme is drawn at random; the blitz draws 3 of 20. Draws never repeat within a game and prefer ids not used in earlier games on the device (`localStorage["wmm:liya:used-questions"]`, kept across the shell's Restart); when a pool is exhausted the oldest-used ids are recycled. Under `?e2e=1` draws use a seeded PRNG (mulberry32, seed = spin number).

**Answer matching.** Answers are lowercased, accents stripped, everything except Latin/Cyrillic letters, digits, apostrophes and spaces replaced by spaces. A question has `accept` = groups of keys; every group must match; within a group any key suffices. A key matches if: (multi-word key) the answer contains it as a substring; (key ≤2 chars) a word equals it; otherwise a word starts with the key, or (key ≥5 letters) a word is within one edit of the key, or the whole answer with spaces/apostrophes removed equals the key. `reject` = words that make the answer wrong regardless.

**Envelope themes.** Nº1 English (postcard m1), Nº2 Travel (m2), Nº3 Tutor & family (m3), Nº4 Dogs (m4).

**Envelope question pool (all 20, verbatim).**

| Envelope · theme | id | Question (verbatim) | Canonical answer | Accepted keys (all groups required) | 🦉 Nudge (verbatim) | Comment after answer (verbatim) |
|---|---|---|---|---|---|---|
| Nº1 · English | jour | Two English words every travel blogger needs both grew out of the French «jour» — “day”. One was first how far you could travel in a day; the other, where you wrote that day down in the evening. Name both. | Journey and journal | [journey] + [journal] | Both start with the same five letters. One you go on, one you write in. | Old French «journée» was a day's travel; «journal» was a daily record. Two words, one day. |
| Nº1 · English | blog | Sailors wrote a ship's speed into a book named after the piece of wood they threw overboard. In 1997 someone began keeping such a book on the Web; in 1999 a friend jokingly split the new word in a different place: “we …”. Finish his joke. | “We blog” (web-log → we blog) | [blog, блог] | The piece of wood is a «log». Put it on the web — then move the space one letter. | Ship's log → web log → “we blog”. Every travel blog is, technically, a ship's log with better photos. |
| Nº1 · English | alphabet | Russian children learn the «азбука» — named after «аз» and «буки», the first two letters of the old Slavic alphabet. English did exactly the same thing, only with the first two letters of the Greek one. Which English word did it get? | Alphabet (alpha + beta) | [alphabet, алфавит] | Greek letters: alpha, beta, gamma… glue the first two together. | Аз + буки = азбука; alpha + beta = alphabet. Every tutor's first lesson is named after its first two letters. |
| Nº1 · English | goodbye | Shakespeare's contemporaries said a pious four-word farewell: “God be with you”. Four centuries squeezed it into a single word, and “God” turned into “good” — under the influence of “good day” and “good night”. What do we say today? | Goodbye | [goodbye, good bye, bye] | Squeeze “God be with you” and change God into good. Two syllables. | God be wy you → godbwye → good-bye. Every goodbye is a tiny blessing in disguise. |
| Nº1 · English | nickname | In Middle English an extra name was “an ekename” — «eke» meaning “also”. But people misheard where the little word “an” ended, and one letter jumped across the gap. What word do we use today? | Nickname (an ekename → a nekename) | [nickname, nick name, nick] | Move the N of “an” over to “ekename” and say it quickly. | An ekename → a nekename → a nickname. (The opposite happened to “a napron”, which became “an apron”.) |
| Nº2 · Travel | posh | Legend says rich passengers sailing from Britain to India paid extra for cabins on the LEFT side going out and the RIGHT side coming home — always in the shade. Their tickets were stamped with a four-letter abbreviation of that rule, in sailors' words. Which English word for “fancy” was supposedly born? | POSH — Port Out, Starboard Home | [posh, port out starboard home] | What do sailors call the left and right sides of a ship? Now take the first letters. | Left = port, right = starboard: Port Out, Starboard Home. Etymologists doubt it; ЧГК adores it. |
| Nº2 · Travel | quarantine | In 14th-century Venice, ships from plague-hit ports had to wait at anchor before anyone could step ashore. The waiting period was named after its length in days — the same number of days and nights that the rain fell on Noah. Which word did every traveller of 2020 learn? | Quarantine (quaranta giorni — forty days) | [quarant…, карантин] | Noah's rain lasted forty days. “Forty” in Italian is «quaranta». | Forty days of rain, forty days at anchor: «quaranta giorni» → quarantine. |
| Nº2 · Travel | travel | Medieval journeys meant mud, robbers and broken wheels. So English took its word for making a journey from the Old French word for exhausting, painful work — which itself came from «tripalium», a three-stake instrument of torture. In modern French it still simply means “work”. Which English verb was born? | To travel (from French «travail») | [travel, travail] | The modern French word for work is «travail». Now say it in English. | Tripalium → travail → travel. Anyone who has slept at an airport knows the etymology is honest. |
| Nº2 · Travel | souvenir | In French it is a verb, “to remember”, and also a noun, “a memory”. In English it is a fridge magnet, a snow globe or a tiny Eiffel Tower in your suitcase. Name the word. | Souvenir | [souvenir, сувенир] | The French word for “to remember” — you bring one home from every trip. | A souvenir is literally a memory you can hold — which makes this whole flat one big souvenir. |
| Nº2 · Travel | holiday | Originally it was just a church feast day — two English words glued together, with Y turning into I on the way. Today a British family uses it for two weeks in Greece, while Americans prefer the word “vacation”. Name it. | Holiday (holy + day) | [holiday, holliday] | Holy + day. Glue them together. | Holy day → holiday. Any day spent travelling with your sister counts as sacred. |
| Nº3 · Tutor & family | pupil | Look closely into someone's eye and you will see a tiny doll there — yourself. The Romans called that reflection «pupilla», “little doll”. Which English word names both the black dot in the eye and the person sitting at a tutor's desk? | Pupil | [pupil, pupill] | A school student — and the dark centre of your eye. Same five letters. | Latin «pupilla» (little doll) and «pupillus» (ward, orphan child) met in one English word. A tutor looks into her pupils' pupils. |
| Nº3 · Tutor & family | school | For the ancient Greeks, «scholē» meant free time — the leisure a free man could spend arguing about philosophy instead of working. Which English word for a place where children definitely do NOT feel at leisure comes from it? | School | [school, scholar, школ…] | Say «scholē» aloud. Where do children go on Monday morning? | Scholē → schola → school. Free time, by etymology. Nobody tell the pupils. |
| Nº3 · Tutor & family | sorority | Latin «frater» is “brother”, and American student clubs for men are called fraternities. Clubs for women were named from the Latin word for “sister”, «soror». What are they called? | Sorority | [sororit…] | Frater → fraternity. Soror → … | Soror → sorority. The original sister society, though nothing beats the one-member version. |
| Nº3 · Tutor & family | mentor | When Odysseus left on a journey that lasted twenty years, he asked an old friend to look after his son and teach him. The goddess Athena sometimes borrowed that friend's shape to give the boy advice. The friend's name became an English word for a wise, trusted teacher. Name it. | Mentor | [mentor, ментор] | It rhymes with “centaur”, almost. It is a trusted adviser who teaches. | Mentor guided Telemachus while Odysseus travelled. A traveller and a teacher in one story — very on-brand for this flat. |
| Nº3 · Tutor & family | cheese | Victorian photographers wanted small, proper mouths, so sitters were asked to say «prunes». In the 20th century photographers wanted the opposite — a wide, toothy smile — and picked a word ending in a long “ee” sound, borrowed from a dairy product. What does everyone say for a family photo? | “Cheese!” | [cheese, cheez, чиз] | A dairy product that ends in a long “ee” sound and forces a smile. | Prunes → cheese: from a prim pout to a grin. Every photo in this archive owes it something. |
| Nº4 · Dogs | canis | Pliny writes that King Juba's sailors brought back two enormous dogs from an Atlantic archipelago, and the islands were named after them. Centuries later those islands lent their name to a small bird that miners took down the pit. Name the islands. | The Canary Islands | [canar…, канар…] | Dog in Latin is «canis». Or think of the yellow bird in the coal mine. | Latin «canis» → Insulae Canariae, the Islands of Dogs → the canary in the coal mine. Dogs first, as it should be. |
| Nº4 · Dogs | dogdays | The Romans blamed the hottest, laziest weeks of summer on the brightest star of the night sky, which then rose together with the sun. The star's nickname came from the constellation of the Big Dog. Which English phrase describes those sleepy weeks of late July and August? | The dog days (of summer) | [dog day, dogday, собачьи] | The star is the Dog Star. The phrase is “the ___ days”. | Sirius, the Dog Star, rising with the sun → «dies caniculares» → the dog days. Biscuit spends all of them on the balcony. |
| Nº4 · Dogs | cynic | The Greek philosopher Diogenes lived in a barrel, begged in the market and mocked everyone. Athenians said he lived like a dog — «kyōn» — and his followers proudly took the nickname. What do we call a person today who believes nobody's motives are sincere? | A cynic | [cynic, циник, kynik] | «Kyōn» → «kynikos». Say it with a C. | Kyōn → kynikos, “dog-like” → cynic. Real dogs, of course, believe the best of everyone. |
| Nº4 · Dogs | underdog | In old dog-fighting slang, the dog that won ended up on top. The one that lost ended up somewhere else — and gave its name to the side everybody secretly cheers for in a cup final. Name that side in one word. | The underdog | [underdog, under dog] | If the winner is the top dog, the loser is the … dog. | Top dog and underdog. The whole world roots for the second one. |
| Nº4 · Dogs | spaniel | This floppy-eared breed is a British favourite — the Cocker, the Springer, the King Charles. Yet its name, through Old French, literally means “Spanish”. Name the breed. | Spaniel | [spaniel, спаниел, spaniol] | España → espaignol → … a Cocker ___. | Old French «espaignol» — Spanish (dog). A traveller's dog, by name. |

("…" marks keys that are prefixes, e.g. `quarant` accepts "quarantine", "quarantaine".) Examples from unit tests: accepted "Journey, journal", "jorney and journal", "the Canaries", "Канары", "P.O.S.H.", "We BLOG!", "Good-bye", "bye!", "a nick name", "Dog-days of summer", "a cynical person"; rejected "journey" alone, "diary", "Galapagos", "dogs", "shade", "fancy", "starboard", "port", "log", "web", "vlog", "weblog", "trip", "work", "top dog", "loser".

**Чёрный ящик.** Answer = the item from the Shoe cabinet ("a lonely sock"); validated as spot id `shoes`. Canonical answer text "A sock".

**Блиц pool (all 20, verbatim; 3 drawn per game).**

| id | Question (verbatim) | Answer shown | Accepted keys | Rejected words |
|---|---|---|---|---|
| b-listen | Rearrange the letters of SILENT into the first thing every good tutor does. | LISTEN | listen | — |
| b-roam | Sounds exactly like the Eternal City, but it's what travellers do with no plan at all. | ROAM | roam | — |
| b-have | Red pen: “We could of sent you a postcard.” Which word should replace «of»? | HAVE | have, 've, ve | — |
| b-short | Which word becomes shorter when you add two letters to it? | SHORT (→ shorter) | short | — |
| b-palindrome | LEVEL, KAYAK, RACECAR read the same backwards. What is such a word called? | A PALINDROME | palindrom…, палиндром | — |
| b-port | Which word ends both the document you show at the border and the place where planes land? | PORT (passport, airport) | port | — |
| b-head | Which word goes before “ache”, “line” and “phone”? | HEAD | head | — |
| b-brush | Which word can follow “tooth”, “hair” and “paint”? | BRUSH | brush | — |
| b-seven | Which odd number becomes “even” when you take away its first letter? | SEVEN | seven, 7 | even |
| b-turkey | Which country shares its English name with the bird served at Christmas? | TURKEY | turkey, turkiye, турци… | — |
| b-lima | Which capital city is an anagram of MAIL? | LIMA | lima, лима | — |
| b-desserts | Read STRESSED backwards. What do you get? | DESSERTS | dessert… | — |
| b-pastperfect | Name the tense: “By the time you called, I had already left.” | PAST PERFECT | past perfect, pluperfect, perfect past | — |
| b-moose | One goose — two geese. One moose — two …? | MOOSE | moose | goose, geese, meese, mooses, meeses |
| b-duck | Which bird's name is also what you do when a ball flies at your head? | DUCK | duck | — |
| b-homophone | “Flour” and “flower”, “right” and “write”: what are such pairs called? | HOMOPHONES | homophon…, homonym…, омофон…, омоним… | — |
| b-months | Some months have 31 days, some have 30. How many have 28? | ALL TWELVE | all, every, each, 12, twelve | — |
| b-post | Which word goes before “card”, “man” and “code”? | POST | post | — |
| b-tea | Which letter of the alphabet sounds exactly like a hot drink? | T (tea) | t, tea | — |
| b-towel | What gets wetter the more it dries? | A TOWEL | towel | tower |

**Postcards / map (`content.ts`, `geo.ts`).** All four memories are DEMO placeholders:

| id | Envelope | Emoji | Postmark (as shown) | City, country | Date (`date`) | Title (shown on polaroid) | Landmark clue | Riddle | Ticket stub kind |
|---|---|---|---|---|---|---|---|---|---|
| m1 | Nº1 | 🚋 | 38.72°N 9.14°W | Lisbon, Portugal | 2019-07-14 18:32 | [DEMO] Yellow tram, wrong stop | A yellow tram rattles up impossible hills; a stone tower stands guard where the river meets the ocean. | Seven hills, one custard tart per hill. Minimum. | TRAM 28 · single ride |
| m2 | Nº2 | 🎺 | 50.06°N 19.94°E | Kraków, Poland | 2017-12-22 16:05 | [DEMO] The trumpet that stops mid-note | Every hour a trumpeter plays from a church tower above a huge market square — and stops in the middle of the tune. | A dragon lives under the castle hill. Allegedly. | MUSEUM · adult + 1 very patient sibling |
| m3 | Nº3 | 🏰 | 55.95°N 3.19°W | Edinburgh, Scotland, UK | 2021-08-09 21:10 | [DEMO] Bagpipes at 9 pm | A castle sits on an extinct volcano; in August the whole city turns into a festival stage. | Bring an umbrella. Then bring a second umbrella. | FESTIVAL FRINGE · 1 admit |
| m4 | Nº4 | ⛪ | 41.39°N 2.17°E | Barcelona, Spain | 2023-04-02 11:47 | [DEMO] The church that is still being built | A basilica that has been under construction since 1882; mosaic lizards and a beach in the same afternoon. | Tapas for dinner at 10 pm is considered early. | BASILICA · timed entry |

Postcard back messages (verbatim, including the visible placeholder prefix): m1 "[ORGANIZER: replace with a real memory] DEMO: We took the tram up the hill, got off at the wrong stop and found the best view in the city anyway. You said that is how all good trips work."; m2 "… DEMO: Hot chocolate, a Christmas market, and a trumpet call from a church tower that stops halfway through every hour. We waited three times to be sure."; m3 "… DEMO: A castle on top of an old volcano, a thousand festival flyers and rain that could not decide what it wanted. You still found the one café that was open."; m4 "… DEMO: We stared at a basilica that has been under construction since 1882 and agreed it is fine to take your time with big things."

Map maths: equirectangular projection, x = (lon − lonMin)·cos(mid-lat)·10, y = (latMax − lat)·10. Default frame 11°W–31°E, 35°N–61°N, grown to include every memory ±4° lon / ±3° lat (demo: 14°W–31°E, 35°N–61°N). Pin correct if √(Δlat² + (Δlon·cos(mean lat))²) ≤ 2.4° (≈ 265 km).

**Timeline clues (`timeline.ts`).** Which part is smudged depends on the memory's position in the content file (index mod 4):

| Memory | EXIF shown (smudged) | Ticket stub (verbatim) |
|---|---|---|
| m1 Lisbon (index 0: year's last two digits) | `20▒▒:07:14 18:32` | TRAM 28 · single ride · valid 14 JUL '19 |
| m2 Kraków (index 1: month) | `2017:▒▒:22 16:05` | MUSEUM · adult + 1 very patient sibling · DEC 22 |
| m3 Edinburgh (index 2: day and time) | `2021:08:▒▒ ▒▒:▒▒` | FESTIVAL FRINGE · 1 admit · day 9, 21:10 |
| m4 Barcelona (index 3: first three year digits) | `▒▒▒3:04:02 11:47` | BASILICA · timed entry · printed 02.04.2023 |

Correct order = ascending `date` (ties accept either order): Kraków (2017-12-22) → Lisbon (2019-07-14) → Edinburgh (2021-08-09) → Barcelona (2023-04-02). Initial order = content order (Lisbon, Kraków, Edinburgh, Barcelona), which is never already solved (if it were, the code reverses or rotates it). With demo data one move ("◀ earlier" on Kraków) solves it. After solving, EXIF boxes show "22 DEC 2017" etc.

**Persisted state** (per mission, cleared by Restart): tab, searched spots, round-table records, top angle, current sector, question start time, carried item, pins, active card, photo order, timeline done, last-found point, interrupt flags, letter open. The used-question list is stored outside the mission namespace and survives Restart.

### Win condition and validation

Success = pressing "💌 Seal the memory archive" with evidence `{ chgk: Records, pins: {id → {lat, lon}}, order: string[] }`. `validate.ts` re-checks from scratch (rejection reasons verbatim):
1. Non-object evidence → "No evidence submitted."
2. Content not exactly 4 memories → "Content error: exactly four memories are required."
3. For each envelope: its record's question id must exist and belong to the envelope's theme → else "Envelope NºN holds no valid question of its theme — its postcard is still sealed."; its stored answer must pass the matcher → else "Envelope NºN was never answered correctly — its postcard is still sealed."
4. Duplicate question ids across envelopes → "The same question was drawn for two envelopes."
5. Blitz record present but not three distinct real blitz ids → "Блиц: the drawn questions are not three distinct blitz questions."
6. Not all six sectors closed (box answered with `shoes`; blitz either won with three correct answers, or lost with the viewers flag and a valid draw) → "The round table is not finished: <labels> still in play."
7. For each memory: missing pin → "Postcard “<title>” has not been pinned on the map."; pin farther than 2.4° → "Postcard “<title>” is pinned in the wrong place."
8. Order not a chronological permutation of the four ids → "The photo timeline is not in chronological order."

Not validated: the score, the timers, whether the first answer was correct, or the order in which things happened.

### Hints (verbatim)

1. "Follow the bar at the top: it always says the next step. Tap Biscuit and follow the paw prints to the envelopes; spin the top for questions. ЧГК questions are solved by logic — every word in the text matters, and the answer is usually one English word. A wrong answer only costs a point, never the game."
2. "From now on the 🦉 nudge is shown under every envelope question (it names the key word to transform). Black box: pairs, puppets, laundry — look near the shoes. Блиц: one-word answers, think puns and anagrams. Postcards: read the postmark against the map grid. Photos: each ticket stub restores its smudged date."
3. "Each envelope question now also shows the answer's first letters (J______ = journey…). Black box = the sock in the shoe cabinet. Timeline, oldest first: Kraków → Lisbon → Edinburgh → Barcelona. Then open the old suitcase in the bedroom."

(Hint 1 uses `DOG_NAME`; hint 3's order is computed from `content.ts`.) In-game effect: from hint 2 the 🦉 nudge is always visible on envelope and box cards; from hint 3 envelope cards also show the masked answer.

### Exact winning walkthrough

1. 🦉 tab: tap Biscuit (optional), then tap Bookshelf (living room), Cutlery drawer (kitchen), Under the rug (hallway), Dog bed (balcony) → four envelopes on the table.
2. Tap "🌀 Spin the top (or flick it)". For whichever sector comes up:
   - Envelope: read the theme, type the answer from the pool table above (e.g. "nickname", "posh", "mentor", "Canary Islands"), press Answer → "Back to the table →".
   - Чёрный ящик (guaranteed by the 3rd spin): "🔍 Search the flat" → tap Shoe cabinet (picks up "a lonely sock") → "⬛ Put it in the box".
   - Блиц: answer the three questions one by one within 20 s each (see blitz table).
3. Repeat until all six sectors are closed. After the last result, "Game over → pin the postcards 🗺️".
4. 🗺️ Atlas: for each stamp, read the postmark and tap the map there: Lisbon 38.72°N 9.14°W; Kraków 50.06°N 19.94°E; Edinburgh 55.95°N 3.19°W; Barcelona 41.39°N 2.17°E (±2.4°). Then "Passport full → rebuild the photo timeline 📷".
5. 📷 Timeline: press "◀ earlier" on Kraków once → Kraków, Lisbon, Edinburgh, Barcelona → "📎 Pin the timeline to the archive".
6. "Follow Biscuit to the bedroom 🐾" → "🧳 Open the old suitcase" (or tap the Old suitcase) → read the letter → "💌 Seal the memory archive" → reward screen.

Verified against `validate.ts`, `__tests__/liya.test.ts` and the Playwright solver (which reads `data-question` from the card and looks the answer up in `puzzles.ts`).

### Other valid solutions / common wrong paths

- Order freedom: envelopes can be found in any order, the top can be spun before any envelope is found (then only Чёрный ящик / Блиц can come up), the atlas can be started after the first postcard, and the timeline can be pinned before the table is finished. Only the suitcase requires everything.
- A wrong first answer or a time-out does not block anything: the envelope/box stays open without a clock until solved; only the score changes.
- A lost blitz is final but still counts as "played" — completion is unaffected.
- Common wrong paths: answering a two-part question with one word ("journey" for `jour`); answering the intermediate word ("log"/"weblog" for `blog`, "fancy" for `posh`, "work" for `travel`); putting the wrong object in the box (e.g. the scarf from the coat rack — 7 scarves are a decoy hint at "pairs"); in the blitz, "even" for b-seven, "geese/meese" for b-moose, "tower" for b-towel; reading the postmark longitude sign wrongly (W vs E) on the atlas; sorting photos by the visible year digits only without using the stubs (works with demo data since years differ).

### Optional AI (Claude) behaviour, if any

None. No `/api/liya` route, no LLM calls.

### Side gags / decorative extras

- ЧГК ritual: gong sound (Web Audio), "Внимание, вопрос!" card, "Время! Ответ!", viewers from rotating towns winning "a book", the crystal owl (Хрустальная сова) for 6 : 0, scoreboard subtitle in Ukrainian "Що? Де? Коли?".
- Decoy furniture texts (houseplant callback to the shell's "raised by a very supportive houseplant" line, "SERENDIPITY" flash card, apostrophes essay, 05:40 airport alarm).
- Meme interrupts: first Shoe-cabinet search ("The dog has found a sock. The sock is not a clue. The dog disagrees." — ironic, since the sock is the black-box answer) and first viewers' point ("GRAMMAR POLICE: someone wrote 'could of'…", which also matches the b-have blitz question).
- Passport stamps, polaroid fallbacks with seasonal skies (snow for winter).

### Known limitations, placeholders, open questions for the reviewer

- **All personal content is placeholder (`IS_DEMO_CONTENT = true`).** Visible to players: polaroid titles start with "[DEMO]", postcard messages start with "[ORGANIZER: replace with a real memory] DEMO:", the dog's name "Biscuit" is a placeholder, the final letter ("Dear brother, …", signed "Liya") is a draft written by the organizer. Cities/dates are demo values; photos `public/media/missions/liya/photo-1.jpg … photo-4.jpg` are not in the repo (illustrated fallbacks are shown). The DEMO badge in the header is shown only in organizer mode.
- The ЧГК questions are general English-etymology trivia, not about Liya's own life; whether they feel personal enough is an open question.
- Envelope questions have no skip: a postcard is only released after a correct answer. A team that cannot solve a question depends on the 🦉 nudge (after a wrong answer) and hint 3's first-letter mask.
- The answer matcher is lenient: any word in the answer can satisfy a group, so an answer listing several guesses (e.g. "fancy posh rich") is accepted; prefix matching accepts inflections ("journeys", "travelling"). After a wrong first answer, unlimited retries are allowed.
- Timers run on wall-clock time from when the card opened, including while the card is minimised during the black-box search; the 70 s for the box includes walking around the flat.
- The black-box "guarantee" steering: SOLUTION.md says the correction is "< 180° of travel"; in code the correction can additionally add or subtract one full turn (360°) to keep the launch speed in range, so the total change can exceed 180° (the landing guarantee still holds).
- Timeline: with demo data the visible EXIF years (2017, 2021) plus stubs make ordering trivial (one move); the ticket-stub mechanic matters more if real memories share a year.
- The atlas has no city labels or borders, only a 5° graticule; at 390 px width the 2.4° tolerance is a radius of roughly 28 px on screen (generous, but there is no zoom).
- The ЧГК terminology on screen is in Russian (with a Ukrainian subtitle on the scoreboard) while questions are in English; whether all players read the Russian labels is an open question.
- The validator cannot verify the score or the first-answer rule (it only checks that a correct answer exists for each envelope); this is by design since the score is cosmetic.
