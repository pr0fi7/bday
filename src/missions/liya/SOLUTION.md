# Liya — The Keeper of Memories · ORGANIZER ONLY

All memories/letter are DEMO placeholders. Edit `content.ts` (memories, dog name, final letter).
The map targets follow `lat`/`lon`, the timeline order follows `date`, so the solution below
changes automatically with your edits (the hints file and Playwright solver also derive from content).
Optional photos: `public/media/missions/liya/photo-1.jpg … photo-4.jpg` (illustrated fallback otherwise).

## 1. Flat & round table (🦉 tab) — «Что? Где? Когда?»
The dog (Biscuit) sits in the room of the next unfound envelope; paw prints lead there. Tap furniture to search.
Each found envelope lands on the **round table** (6 sectors: 4 envelopes + Чёрный ящик + Блиц). Every sector is played
once; the game ends when all six are closed. 6 : 0 shows the 🦉 Хрустальная сова (score never blocks completion).
Spin the top (button, or flick it). Real ЧГК rule: if the arrow points at an empty (not yet found) or played sector, it moves on clockwise.

**Чёрный ящик is guaranteed**: if the top hasn't landed on it in the first two spins, the 3rd spin is steered onto it
(the launch speed is nudged by < 180° of travel, so the spin still looks natural). Every game has it exactly once.

**Rules on the card**
- Envelopes & black box: 1 minute to argue → gong → «Время! Ответ!» 10 s for one final answer. The FIRST answer
  decides the point (wrong / no answer → телезрители). After that the sector stays open, no clock, until cracked
  (you need the postcard / the sock). A 🦉 nudge appears after a wrong answer.
- Блиц (strict): 3 questions, 20 s each, ONE answer each, no answering after the gong (the box locks).
  All three right → знатоки; one miss or the gong → телезрители and the blitz is over (closed, no retry).

**Random questions** (`puzzles.ts`): each envelope draws a random question of its theme, the blitz draws 3 of 20.
Used ids are remembered on the device (`localStorage["wmm:liya:used-questions"]`, survives Restart), so replays get new
questions until a pool runs out (then the oldest are recycled). Under `?e2e=1` draws are seeded.

| Sector | Where found | Theme · pool |
|---|---|---|
| Nº1 | Living room → **Bookshelf** | English: journey+journal · (we) blog · alphabet · goodbye · nickname |
| Nº2 | Kitchen → **Cutlery drawer** | Travel: posh · quarantine · travel (travail) · souvenir · holiday |
| Nº3 | Hallway → **Under the rug** | Tutor & family: pupil · school · sorority · mentor · cheese |
| Nº4 | Balcony → **Dog bed** | Dogs: Canary Islands · dog days · cynic · underdog · spaniel |
| ⬛ Чёрный ящик | always on the table | “Search the flat”, tap the **Shoe cabinet** (lonely sock), “Put it in the box” |
| ⚡ Блиц | always on the table | 3 of: listen, roam, have, short, palindrome, port, head, brush, seven, Turkey, Lima, desserts, past perfect, moose, duck, homophone, all (months), post, T (tea), towel |

The drawn question id is on the card (`data-question`); answers + accepted variants are in `puzzles.ts`.
Hint 2 shows the 🦉 nudge on every envelope question; hint 3 also shows the answer's first letters.
Meme interrupts: shoe cabinet (first search), first point to the viewers.

## 2. Atlas (🗺️ tab) — pin the postcards
Closing the last round-table card jumps straight here; the objective bar at the top always names the next step ("Go →").
Select a postcard stamp, read the postmark coordinates (back of the card), tap that spot on the map.
Tolerance ≈ 2.4° (~250 km). Correct pins reveal the city and add a passport stamp.

| Postcard | Postmark | City |
|---|---|---|
| m1 🚋 | 38.72°N 9.14°W | Lisbon |
| m2 🎺 | 50.06°N 19.94°E | Kraków |
| m3 🏰 | 55.95°N 3.19°W | Edinburgh |
| m4 ⛪ | 41.39°N 2.17°E | Barcelona |

## 3. Timeline (📷 tab, unlocks when all 4 are pinned)
Each EXIF timestamp is partly smudged; the ticket stub restores the missing part.
Target play time: expert ≈ 6–7 min, helper ≈ 8–9 min.
Use ◀ earlier / later ▶ to order oldest → newest, then **Pin the timeline**:

**Kraków (2017-12-22) → Lisbon (2019-07-14) → Edinburgh (2021-08-09) → Barcelona (2023-04-02)**

## 4. Final letter
Requires the round table finished + timeline. Follow the dog to the bedroom → **Old suitcase** (or the “Open the old suitcase” button) → read the letter →
**💌 Seal the memory archive** (submits; the validator re-checks all answers, pins and order).
