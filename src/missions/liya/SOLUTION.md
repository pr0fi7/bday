# Liia — The Keeper of Memories · ORGANIZER ONLY

Real memories live in `content.ts` (titles, places, approximate dates, postcard texts, photos, the letter).
Dog: **Benjamin**, a corgi. Photos: `public/media/missions/liya/`. Target: ~4–5 min first time.

## 1. Flat (🦉 tab) — Benjamin's hunt (~30 s)
Tap Benjamin → he walks to the room, paw prints lead there, the target spot glows.
1. **📚 Bookshelf** (living room) → the sealed envelope (its ЧГК question goes onto the round table).
2. **🐶 Dog bed** (balcony) → postcard **“Three Travelers, Four Paws”** (Ardennes).
Other furniture = harmless decoys (first decoy shows one meme interrupt).

## 2. Round table — «Что? Где? Когда?» (3 sectors, game to 3, ~2 min)
Spin the top (~1.5 s). If the arrow points at a played / still-empty sector it moves on clockwise. All three are played.

| Sector | Task | Releases postcard |
|---|---|---|
| ✉️ Конверт | 1 random question from the 20-question pool (English etymology, travel, tutor & family, dogs) | “Our Little Bicycle Expedition” (Kurakhove) |
| ⬛ Чёрный ящик | “Search the flat”, tap **👟 Shoe cabinet** (lonely sock), “Put it in the box”. Tapping Benjamin during the hunt lights up the shoe cabinet. | “The Camino” (Santiago) |
| ⚡ Блиц | 3 one-word questions, 20 s each, one answer each. Lost blitz = viewers' point, **postcard still released**. | “Paris by Car” |

Envelope / box: 1 min (+10 s «Время! Ответ!»). The FIRST answer decides the point; after a wrong answer or the gong
the clock stops and the team keeps trying (🦉 nudge appears). Answers: the right word plus at most one extra word —
lists of guesses (“fancy posh rich”) are rejected. Hint 2 shows the nudge, hint 3 the answer's first letters.
Drawn question id is on the card (`data-question`); answers in `puzzles.ts`.

## 3. Atlas (🗺️) — pin the postcards (~30 s)
Pick a stamp, tap the place. A tap counts for the **nearest** memory marker within ~5° (~500 km), so tapping the
country name works. Markers are approximate:

| Postcard | Tap | Marker |
|---|---|---|
| Our Little Bicycle Expedition | eastern Ukraine | ≈ Kurakhove area (47.98 N, 37.28 E) |
| Paris by Car | northern France | Paris |
| The Camino | north-west Spain | Santiago de Compostela (route's destination) |
| Three Travelers, Four Paws | southern Belgium | ≈ Ardennes region (50.25 N, 5.6 E) |

## 4. Timeline (📷) — tap oldest → newest (~20 s)
Tickets: ≈2016 · October 2024 · summer 2025 · New Year 2025→2026.
**Kurakhove → Ardennes → Camino → Paris**, then “Pin the timeline”. Wrong order clears instantly.

## 5. Letter
“Follow Benjamin to the suitcase” → **🧳 Open the old suitcase** → the letter to Liia (scrollable; fold / reopen any time)
→ **💌 Seal the memory archive** (validator re-checks hunt, all three sectors, pins and order).

## Media
- Kurakhove: no photo → illustrated bicycle postcard (SVG).
- Paris: `paris-night.jpg` (postcard + timeline, brightened via CSS), `paris-street.jpg` (extra: atlas once pinned + after the timeline).
- Camino: `camino-santiago.jpg` (postcard + timeline), `camino-coast.mp4` + `camino-coast-poster.jpg` (extra, muted, “on the Camino”).
- Ardennes: `ardennes-benjamin.jpg` (postcard + timeline; no claim about where the train went).
