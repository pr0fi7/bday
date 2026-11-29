# DMYTRII — Mountain Leader Exam (Murmeltal) · ORGANIZER ONLY

Group of 5 incl. 2 beginners, depart A 14:00, arrive F by 16:45.
**Prüfungsformel:** minutes = km ÷ 3 × 60 + ascent ÷ 300 × 60 (descent counts 0).
Forecast: storm from 15:45 above 1600 m; rule: off exposed terrain 15 min before.

**English:** visible "EN ⇄ / DE ⇄" pill in the notebook header. Easter eggs still work: compass rose
on the map 3× (press ⤢ "whole sheet" first, the default view is the work area) or the LEGENDE title 3×.
Stored in `localStorage["wmm:dmitrii:lang"]` (survives Restart). Shell rejection reasons are German.

A "🎯 ZIEL/GOAL" line under the notebook header says what to do in every stage.

## Stage 1 — Auftrag
"Auftrag verstanden — Karte öffnen" (scrolls the map back into view on phones).

## Stage 2 — Route & Marschtabelle (two valid routes)
Tap waypoints on the map (🧭 ROUTE) **or** the "Nächster Punkt" buttons (neighbours of the last point).
km are filled by the Kurvimeter; **descent legs (ascent 0) are filled automatically too** — the player
types minutes only for climbing legs. Each row shows the ascent (↑ 120 m).

| route | legs (km / min) | typed by player | arrival (no break) |
|---|---|---|---|
| **Col** A–B–D–F | 1.2/48 · 0.9/30 · 1.6/32 (auto) | 48, 30 | **15:50** |
| **Forest** A–B–H–F | 1.2/48 · 1.0/20 (auto) · 2.6/52 (auto) | 48 | **16:00** |

Breaks 0/10/20/30 min at B, D or H:
- Col route: you must leave D by 15:30 → max **10 min** total at B+D (20 → "15:38", 30 → "15:48" rejected).
- Forest route: the **16:45 deadline** binds: e.g. B30 + H30 → 17:00 rejected; B30 + H10 = 16:40 ok.
- No break at all → the beginners take a 10-min chocolate break at B anyway (story + timetable).
Tolerance: minutes ±2. Fun extra after approval: DIN 33466 time.

## Stage 3 — Tour (live)
The group walks A → B (arrives **14:48**; ~2 s animation). Radio: storm now from **15:30**; D closed, H open.
Decision panel: ① **Umkehrzeit** = 15:30 − 15 buffer − 30 (B→D) = **14:45** (type it or −5/−1/+1/+5 from 15:30;
accepted 14:30–14:47). A live "Prüfe deine Umkehrzeit" box compares the **player's own** turnaround with the
earliest departure from B (14:48 + planned B break, or 14:58 with the chocolate strike) and says
"Joch noch drin" / "zu spät fürs Joch". With the correct 14:45 it always says "too late" → ② choose **↘ Alm H**
(signpost or map) → ③ "Entscheidung treffen". The Alm cheese stop is shown (planned H break, else 10 min).
Arrival via H = 16:00 + B-break (incl. strike) + cheese stop → **16:10–16:40** for legal plans
(e.g. col plan no breaks: 14:58 + 20 + 10 + 52 = 16:20). → "Prüfungsprotokoll unterschreiben".

## Wrong paths (visible consequences)
- A–G–F (T4) → rejected + marmot meme. B–C → "GESPERRT … Kühlschrank".
- Col route with 20/30-min break → "Pausen-Panorama mit Blitz?". Forest with B30+H30 → "Abendessen wartet nicht".
- At B → Joch D → lightning, and the text explains it with the player's own turnaround:
  correct turnaround → "eure eigene Umkehrzeit 14:45 war da schon vorbei"; wrong one (e.g. 15:15, which makes
  the check box say "Joch noch drin") → "falsch gerechnet: Gewitter − Puffer − Aufstieg"; none → "ohne Umkehrzeit".
- Parkplatz A → marmot eats dinner. Hochjoch C → closed.
- Alm H with missing/wrong turnaround → "Richtige Richtung, falsche Begründung" (15:15 forgot the climb,
  15:00 forgot the buffer, ≥14:48 too late, <14:30 too early).

## Remaining guards
`lateEvent` (arrival after 16:45 *after* the decision) cannot happen with UI-produced evidence (decision breaks
are derived from the approved plan); it stays as a validator guard against hand-crafted evidence.

## Fastest path (~2 min if you know it)
Accept brief → buttons A, B, H, F → type 48 → submit → Abmarsch → Copy → 14:45 → Alm H → Entscheidung → sign.
