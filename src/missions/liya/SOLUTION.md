# Liya — The Keeper of Memories · ORGANIZER ONLY

All memories/letter are DEMO placeholders. Edit `content.ts` (memories, dog name, final letter).
The map targets follow `lat`/`lon`, the timeline order follows `date`, so the solution below
changes automatically with your edits (the hints file and Playwright solver also derive from content).
Optional photos: `public/media/missions/liya/photo-1.jpg … photo-4.jpg` (illustrated fallback otherwise).

## 1. Flat & round table (🦉 tab) — «Что? Где? Когда?»
The dog (Biscuit) sits in the room of the next unfound envelope; paw prints lead there. Tap furniture to search.
Each found envelope lands on the **round table** (6 sectors: 4 envelopes + Чёрный ящик + Блиц; game to 6).
Spin the top (button, or flick it with a finger/mouse; settles in ~2.5 s). Real ЧГК rule: if the arrow points at an empty
(not yet found) or played sector, it moves on clockwise. Each question has a 60 s clock (Блиц: 20 s per item). The clock never blocks: answer as soon as you know.

Scoring: the **знатоки** get the point if the first answer is right before the gong. A wrong answer or the gong
gives the **телезрители** the point — but the question stays open and can still be answered (nobody gets stuck).
6 : 0 shows the 🦉 Хрустальная сова. The score never blocks completion.

| Sector | Where found | Answer (free text, variants accepted) |
|---|---|---|
| Nº1 «jour» | Living room → **Bookshelf** | **journey + journal** (both words needed) |
| Nº2 «canis» | Kitchen → **Cutlery drawer** | **Canary** Islands / canaries / Канары |
| Nº3 POSH | Hallway → **Under the rug** | **posh** / P.O.S.H. / “port out starboard home” |
| Nº4 log | Balcony → **Dog bed** | **blog** / “we blog” / блог |
| ⬛ Чёрный ящик | always on the table | press “Search the flat”, tap the **Shoe cabinet** (lonely sock), “Put it in the box”. Any other object = viewers' point, try again |
| ⚡ Блиц | always on the table | **LISTEN** · **ROAM** · **HAVE** |

Envelope questions release one postcard each (no city name, only postmark + landmark clue).
Questions/answers are editable in `puzzles.ts` (`accept` groups). Meme interrupts: shoe cabinet (first search),
first point to the viewers.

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
