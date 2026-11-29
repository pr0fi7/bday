## 2. The Mountain Leader Exam — Dmitrii (`dmitrii`)

**Who this is for.** Dmitrii introduced the birthday person to climbing. Identity theme (`src/content/friends.ts`): "Openness and exploration. He introduced him to climbing." Dossier: "Clearance: ALPINE. Can read contour lines faster than menus." The game is a simulated German-language mountain-leader exam. The player plans a guided hike on a topographic map and then makes a safety call when the weather changes. The default language is German, with a hidden English mode.

**Concept in one paragraph.** The player is a candidate in a "Bergwanderführer" (mountain hiking leader) exam on a fictional map sheet, "Murmeltal · Prüfungsblatt 7". The task is to lead 5 people, 2 of them beginners, from car park A to valley hut F by 16:45, with a thunderstorm forecast above 1600 m. Stage 1 is a written brief. Stage 2 is route planning plus a "Marschtabelle" (route card) that the player fills in using a fixed exam formula. Stage 3 is the live tour: the group walks to junction B, then a radio message brings the storm forward. The player must work out the turnaround time ("Umkehrzeit") and choose the safe direction.

The tone is a dry German exam board with absurd asides:
- a marmot that files complaints,
- beginners in trainers,
- a rock "the size of a fridge",
- cheese at the Alm.

Visual identity:
- Left or top: an SVG topographic map with hillshade relief, 20 m contours, a 1 km grid, forests, trail symbols, hazard triangles, huts, spot heights and a compass rose.
- Right or bottom: a "field notebook" on lined yellow paper, with an orange (#e8641b) accent and red rubber stamps ("Genehmigt" / "Abgelehnt", "BESTANDEN" / "DURCHGEFALLEN").

Shell texts:
- Title: "The Mountain Leader Exam".
- Tagline: "Five hikers. Two beginners. One closed path. Deadline 16:45."
- Opening hook: "ACHTUNG. Die Prüfungskommission ist da. The AI has packed only a lanyard and confidence." ("ACHTUNG. The examination board is here.")
- Corrupted record: "RECORD DAMAGED: AI believes the Subject discovered climbing by falling up a staircase."

**Target time / difficulty.**
- **Expert** (hiker who knows "Gehzeitberechnung", the standard German walking-time calculation): about 5–7 minutes. That covers reading the brief, tapping 4 waypoints, typing 3 numbers, and one backwards time calculation.
- **Non-expert with a helper**: about 10–15 minutes. Most of the time goes to German reading, the formula and the turnaround logic.

There are three "aha" moments:
1. The 20-minute break that looks harmless is rejected on the col route, because the group would still be on the exposed col at 15:38.
2. At junction B at 14:48, the correct turnaround time is 14:45. The group is therefore 3 minutes too late for the col and must switch to the forest trail.
3. The decision step needs both the correct direction **and** the correct reasoning (the turnaround time).

There is no tutorial-card modal in this mission. The briefing tab serves as the tutorial.

### Hidden English toggle
All UI texts exist in German (`de`, default, "official exam language") and English (`en`).
- Tapping the **compass rose** on the map 3 times within 1.5 s toggles the language. Tapping the **"LEGENDE"/"LEGEND" title** in the briefing 3 times does the same.
- Toggling shows a toast:
  - "🇬🇧 English mode — the commission pretends not to notice"
  - or "🇩🇪 Deutsch — Amtssprache wiederhergestellt" ("German — official language restored").
- The choice is stored in `localStorage["wmm:dmitrii:lang"]` and survives the shell's Restart.
- Open verdicts are re-rendered in the new language.
- The shell-level validation reason is always German.
- Nothing in the UI points to the toggle. The intended discovery is by accident or from the organizer.

### Player flow, step by step

**Layout.**
- Desktop: map on the left (flex) and a 440px notebook on the right.
- 390px mobile: map on top (56% of viewport height) and the notebook below, scrolling.

Notebook header:
- Title line: "PRÜFUNGSAKTE · BERGWANDERFÜHRER" (EN: "EXAM FILE · MOUNTAIN LEADER").
- Stage counter: "Stufe n/3" (EN: "Stage n/3").
- Tabs: "Auftrag" ("Brief"), "Plan", "Tour". The Plan and Tour tabs appear as each stage is reached.

Map controls:
- Pan by dragging, zoom with the mouse wheel or pinch, and "+", "−" and "Ganzes Blatt" ("Whole sheet") buttons.
- Tool toggle: "🧭 ROUTE" / "📏 MESSEN" (EN "📏 MEASURE").
- Waypoints are tapped within a radius of about 60 map-metres.

**Map content.** Each point label shows its letter and its height ("1570 m").

| ID | Name (DE / EN) | Height | Note (DE) |
|---|---|---|---|
| A | Parkplatz Wiesenboden / Wiesenboden car park | 1450 m | start |
| B | Wegkreuz Lärchenegg / Lärchenegg junction | 1570 m | junction |
| C | Biwak Hochjoch / Hochjoch bivouac | 1750 m | hut |
| D | Edelweißhütte (Murmeljoch) / Edelweiss hut (Murmel col) | 1630 m | hut on the col, exposed |
| F | Talhütte Murmelgrund / Murmelgrund valley hut | 1430 m | goal |
| G | Grauer Sattel / Grauer Sattel (grey saddle) | 1800 m | pass |
| H | Almhütte Kuhglocke / Kuhglocke Alm hut | 1520 m | hut in the forest |

Other map content:
- Trail styles: open trails are solid red; technical (T4) routes are black dashed; closed trails are grey dotted.
- Hazard triangles: "Steinschlag · GESPERRT" ("Rockfall · CLOSED"), "ausgesetzt · T4" ("exposed · T4"), "Geröll · Drahtseil" ("Scree · cables"), "Grat · exponiert" ("Ridge · exposed").
- The 1600 m contour is drawn in red as the storm line.
- Named peaks with spot heights: Hochjoch, Murmelkopf, Graukogel, Steinmandl, Ostgrat.
- "Missweisung 3° O" ("Declination 3° E") and "Äquidistanz 20 m · Gitter 1 km · fiktiv" ("Contour interval 20 m · grid 1 km · fictional").

Tapping a waypoint shows an info card in the notebook with its name, height, note and connecting trails. Example notes (DE → EN):
- D: "Hütte direkt auf dem Joch — offener Grat, exponiert. Saisonbetrieb: Status unklar." → "Hut right on the col — open ridge, exposed. Seasonal: status unclear."
- H: "Bewirtschaftete Alm im Wald, Notunterkunft. Käse. Sehr viel Käse." → "Staffed Alm hut in the forest, emergency shelter. Cheese. A lot of cheese."
- F: "ZIEL. Abendessen 17:00 — Ankunft spätestens 16:45." → "GOAL. Dinner 17:00 — arrive by 16:45."
- A: "Treffpunkt. Brunnen, Toiletten, ein sehr selbstbewusstes Murmeltier." → "Meeting point. Fountain, toilets, one very self-confident marmot."

**Stage 1 — Auftrag (Brief).** Verbatim DE, with the EN version in brackets:
- Kicker: "AMTLICH · PRÜFUNGSKOMMISSION ALPINE FÜHRUNG" [OFFICIAL · ALPINE LEADERSHIP EXAM BOARD]
- Title: "Prüfung: Bring alle 5 zum Abendessen" [Exam: get all 5 to dinner]
- 👥 "5 Personen, davon 2 Anfänger (Turnschuhe, enorme Motivation)." [5 people, 2 of them beginners (trainers, enormous motivation).]
- 🕑 "Abmarsch 14:00 am Parkplatz A → Talhütte F. Ankunft spätestens 16:45." [Depart 14:00 at car park A → valley hut F. Arrive by 16:45.]
- ⛈ "Prognose: Gewitter ab ca. 15:45 oberhalb 1600 m. Regel der Bergwacht: 15 min vorher weg vom exponierten Gelände." [Forecast: thunderstorms from about 15:45 above 1600 m. Mountain-rescue rule: be off exposed terrain 15 min before.]
- ☕ "Pausen planst du. Anfänger ohne Pause = Anfänger mit eigener Meinung." [You plan the breaks. Beginners without a break = beginners with opinions.]
- Box "PRÜFUNGSFORMEL (VERBINDLICH)" [EXAM FORMULA (BINDING)]: "Gehzeit [min] = km ÷ 3 × 60 / + Aufstieg [m] ÷ 300 × 60 / Abstieg zählt 0." [Time [min] = km ÷ 3 × 60 / + ascent [m] ÷ 300 × 60 / Descent counts 0.]
- Box "MELDUNGEN DER BERGWACHT" [MOUNTAIN RESCUE NOTICES]:
  - "Hochjochsteig B–C: GESPERRT (Steinschlag)." [Hochjoch path B–C: CLOSED (rockfall).]
  - "Grauer Steig A–G–F: T4, Drahtseil, ausgesetzt." [Grauer Steig A–G–F: T4, fixed cables, exposed.]
  - "Edelweißhütte D (auf dem Joch): Saisonende? Status unklar." [Edelweiss hut D (on the col): end of season? Status unclear.]
  - "Waldweg B–H–F: länger, aber im Wald und unter 1600 m." [Forest trail B–H–F: longer, but in the woods and below 1600 m.]
- Legend "LEGENDE" (the hidden toggle) with 9 symbol rows.
- Footer: "Bewertet wird nicht Tempo, sondern ob alle fünf zum Abendessen erscheinen. Das Murmeltier zählt nicht zur Gruppe." [Speed is not graded — only whether all five show up for dinner. The marmot is not part of the group.]
- Button: "Auftrag verstanden — Karte öffnen ▶" [Understood — open the map ▶]. After pressing it, a stamp reads "Auftrag bestätigt" [Brief acknowledged]. Tapping the map before acknowledging shows: "Erst den Auftrag bestätigen (Tab „Auftrag“)." [Acknowledge the brief first.]

**Stage 2 — Route & Marschtabelle (Plan).**

Help line: "🧭 Punkte von A nach F antippen. Das Kurvimeter misst die km — du rechnest die Gehzeit." [Tap points from A to F. The map wheel measures the km — you work out the time.]

Building the route (🧭 ROUTE tool):
- The first point must be A. Otherwise: "Die Tour startet am Parkplatz A." On success: "Start: A — Parkplatz Wiesenboden."
- Each next point must be connected by a trail:
  - Not connected: "Kein Weg von X nach Y. Querfeldein mit Anfängern? Nein." [No trail from X to Y. Cross-country with beginners? No.]
  - Already on the route: "X ist schon in der Route." [X is already on the route.]
  - Added: a map toast names the leg, e.g. "A → B: Lärchenweg". The toast is green for open trails and red for closed or T4 trails. Closed and T4 legs **can** be added; they are rejected on submit.
- Tapping the last point again removes it ("X entfernt."). The notebook also has "↶ Zurück" [Undo] and "Löschen" [Clear] buttons.
- Route chips show the leg symbols: "—" for open, 🌲 for forest, ✕ for closed, ⚠ for T4.

Route card: for each leg, one row reads "from height → to height", e.g. "A 1450 → B 1570". Each row has:
- **km 📏**: filled automatically by the Kurvimeter (map wheel) with 1 decimal and a German decimal comma (e.g. "1,2"). The player does not type it.
- **Gehzeit min** [time min]: a text input. The player types the minutes.
- A live arrival-time preview (hh:mm) computed from the player's own numbers.

Under every intermediate waypoint there is a row "☕ Pause an X" [Break at X] with chips 0 / 10′ / 20′.

The footer shows:
- "Anfänger-Laune" [Beginner mood]:
  - 😩 "„Wann ist Pause?“" ["Are we there yet?"] when there are no breaks,
  - 😄 "Käse-Euphorie" [cheese euphoria] when total breaks are 20 or more, or there is any break at H,
  - 🙂 "zufrieden" [content] otherwise.
- "Deine Ankunft F" [Your arrival F] with the predicted time.

📏 MESSEN tool:
- Help: "Kurvimeter: Weg antippen = Wegstrecke. Freie Stelle = Lineal (Luftlinie)." [Map wheel: tap a trail = trail length. Tap open ground = ruler (straight line).]
- Tapping a trail highlights it and logs its official length with 2 decimals, e.g. "Kurvimeter H–F: 2,60 km", in a "KURVIMETER-PROTOKOLL" [MAP WHEEL LOG] (max 9 entries). Open legs added to the route are logged automatically.
- Tapping open ground adds ruler points.
- "✕ Messung löschen" [Clear] removes the measurement.

Button "Plan der Kommission vorlegen ▶" [Submit plan to the board ▶] submits the plan.
- On rejection, a red "Abgelehnt" [Rejected] stamp appears with the reason (see Validation). Card cells turn green or red when the problem is in the card.
- On approval, a green "Genehmigt" [Approved] stamp appears with: "Plan genehmigt. Ankunft laut Prüfungsformel: 16:00." [Plan approved. Arrival by the exam formula: …]. Below it is a fun fact: "🤓 Fun-Fact: Nach DIN 33466 (4 km/h, ↑300 m/h, ↓500 m/h) wärt ihr nur 1:29 h reine Gehzeit unterwegs — 22 min schneller. Die Kommission rechnet lieber mit Anfänger-Tempo." [Fun fact: by DIN 33466 … pure walking time would be 1:29 h — 22 min faster. The board prefers beginner pace.] For the forest route the figures are 1:35 h and 25 min.
- After approval the buttons are "🔓 Plan ändern" [Change plan], which asks to confirm "Plan ändern? Die Genehmigung verfällt." [Change the plan? The approval will be void.], and "Abmarsch! 🥾" [Let's go! 🥾].
- Meme interruption 0 ("📣 BERGWACHT BULLETIN: A marmot has filed a formal complaint about your route.") fires on a plan rejected for a closed or T4 trail.

**Stage 3 — Tour (live).**

Pressing "Abmarsch!":
- triggers meme interruption 1 ("📣 One of the beginners asks if the summit has Wi-Fi. Please remain professional."),
- switches to the Tour tab,
- shows "🥾 Die Gruppe ist unterwegs …" [The group is on its way …].

A group marker walks the planned route on the map with a 🕑 clock at 14 virtual minutes per real second. The walk from A to B takes about 3.4 s and is instant in test mode.

At B (always 14:48) a modal radio message appears. Verbatim DE, with EN in brackets:
- "+++ FUNKSPRUCH · BERGWACHT +++" [+++ RADIO · MOUNTAIN RESCUE +++]
- "⚡ GEWITTER KOMMT FRÜHER" [⚡ STORM COMING EARLY]
- "Es ist 14:48, ihr steht an Kreuzung B. Neue Lage: Gewitter schon ab 15:30 oberhalb 1600 m." [It is 14:48, you are at junction B. Update: thunderstorms from 15:30 above 1600 m.]
- "Hüttenstatus:" [Hut status:]
  - ❌ "Edelweißhütte D (Joch): GESCHLOSSEN — Saisonende." [Edelweiss hut D (col): CLOSED — end of season.]
  - ✅ "Almhütte H (Wald): OFFEN, Stube warm, Käse da." [Alm hut H (forest): OPEN, warm room, cheese available.]
- Only if no break was planned at all: "🍫 Die Anfänger setzen sich auf einen Stein: 10 min Schoko-Pause. Ungeplant, unverhandelbar." [The beginners sit down on a rock: 10 min chocolate break. Unplanned, non-negotiable.]
- Button: "Verstanden — Lage beurteilen" [Copy — assess the situation].

After the button, the map changes:
- the terrain above 1600 m is hatched,
- a badge reads "⚡ GEWITTER ab 15:30 / oberhalb 1600 m (schraffiert)" [STORM from 15:30 / above 1600 m (hatched)],
- hut badges appear: D "✕ zu" [shut], H "✓ offen" [open], C "✕ zu".

Decision panel "Entscheidung an Kreuzung B" [Decision at junction B]:
- The radio text is repeated.
- **"LAGE"** [SITUATION] strip: `14:48 jetzt an B` · `15:30 Gewitter > 1600 m` · `15 min Puffer Bergwacht` · `30 min ↗ B → Joch D (1630 m)`.
- The question "Umkehrzeit: Bis wann müsst ihr spätestens von B zum Joch D los?" [Turnaround: latest time to leave B for col D?] has a text input (placeholder `hh:mm`) and −5 / +5 buttons. When the field is empty, the steppers start from 15:30. The help line reads: "Rückwärts rechnen: Wann müsst ihr oben am Joch wieder weg sein?" [Work backwards: when must you be off the col again?]
- **"WEGWEISER · B 1570 m"** [SIGNPOST] has 4 arrow buttons:
  - "↗ Joch D · 30 min · 1630 m"
  - "↘ Alm H · 20 min · 1520 m"
  - "↑ Hochjoch C · gesperrt" [closed]
  - "↙ Parkplatz A · 24 min · 1450 m"
  
  Tapping a neighbouring waypoint on the map selects the same direction.
- The main button reads "Richtung wählen (Wegweiser oder Karte)" [Pick a direction (signpost or map)], then "Entscheidung treffen ▶" [Make the call ▶].

Possible outcomes of "Entscheidung treffen":

| Choice | Result |
|---|---|
| **Joch D** (any turnaround) | Animated walk up. Lightning on the ridges. Red stamp "DURCHGEFALLEN" [FAILED] with the text: "⚡ 15:18 am Joch. Edelweißhütte: GESCHLOSSEN. Um 15:30 kracht's — allen stehen die Haare zu Berge, die Anfänger filmen. Die Umkehrzeit war vorbei." [15:18 on the col. Edelweiss hut: CLOSED. At 15:30 it cracks — everyone's hair stands on end, the beginners are filming. The turnaround time had passed.] The time is 15:28 if there was a 10-minute break at B, 15:38 for 20. "Murmeltier: Pfeift dreimal. Das heißt: „Ich hab's euch gesagt.“" [Marmot: Whistles three times. Meaning: "Told you so."] Button "↺ Zurück an Kreuzung B" [Back to junction B]. |
| **Parkplatz A** | "🅿️ Sicher am Parkplatz. Trocken. Hungrig. Das Abendessen um 17:00 isst jetzt das Murmeltier." [Safe at the car park. Dry. Hungry. The marmot is eating your 17:00 dinner now.] Then retry. |
| **Hochjoch C** | "🪨 B–C ist GESPERRT. Ein Stein so groß wie ein Kühlschrank hat das bereits entschieden." [B–C is CLOSED. A rock the size of a fridge has already decided that.] Then retry. |
| **Alm H**, turnaround missing | Inline "Abgelehnt": "Umkehrzeit fehlt — die Kommission will die Begründung sehen." [Turnaround time missing — the board wants to see your reasoning.] |
| **Alm H**, wrong turnaround | Inline "Abgelehnt": "Richtige Richtung, falsche Begründung: …" [Right direction, wrong reasoning: …] followed by one of the four variants listed after this table. |
| **Alm H**, correct turnaround | Animated walk via H to F. Green stamp "BESTANDEN" [PASSED]. |

The four "wrong turnaround" variants:
- around 15:15 ("walk"): "Bis dahin müsst ihr das Joch VERLASSEN — der Aufstieg von B dauert auch noch." [that is when you must LEAVE the col — the climb up from B takes time too.]
- around 15:00 ("buffer"): "Fast — der 15-min-Puffer der Bergwacht fehlt." [almost — the 15-min mountain-rescue buffer is missing.]
- before 14:30 ("early"): "zu früh. So vorsichtig müsstet ihr nicht sein — rechne vom Gewitter rückwärts." [too early. No need to be that cautious — work back from the storm.]
- any other late time ("late"): "zu spät. Mit dieser Umkehrzeit steht ihr noch am Grat, wenn's kracht." [too late. With that turnaround you are still on the ridge when it cracks.]

On the **first** failed outcome (D, A or C), meme interruption 0 fires (the marmot complaint).

Success texts:
- "Ankunft Talhütte 16:20. Alle fünf sitzen am Tisch." [Arrival at the valley hut 16:20. All five at the table.]
- 💧 "Die Anfänger: nass bis auf die Socken, aber glücklich." [soaked to the socks, but happy]
- 🧀 "Auf der Alm gab's Käse, während oben am Joch die Blitze einschlugen." [Cheese at the Alm while lightning hit the col above.]
- If the chocolate strike happened: 🍫 "Deine Notfallschokolade ist allerdings weg." [Your emergency chocolate, however, is gone.]
- If the original plan was the forest route: 🌲 "Dein Waldweg-Plan hat das Gewitter schon eingepreist. Weitsicht +1." [Your forest-trail plan had already priced in the storm. Foresight +1.] If it was the col route: 🔁 "Plan B (wörtlich): Umkehrzeit um 3 Minuten verpasst — und richtig umgeplant." [Plan B (literally): missed the turnaround by 3 minutes — and re-planned correctly.]
- "Murmeltier: Pfiff der Anerkennung. Kurz." [Marmot: Whistles in approval. Briefly.]

The final button "Prüfungsprotokoll unterschreiben ✍" [Sign the exam record ✍] submits to the validator, which leads to the reward screen. The in-mission confirmation reads "Prüfung bestanden. Die Kommission sucht einen Stift …" [Exam passed. The board is looking for a pen …].

### Rules, data and formulas

**Exam formula (Prüfungsformel).** Leg minutes = km ÷ 3 × 60 + positive ascent ÷ 300 × 60. Descent counts 0. Ascent is the height difference between the leg's end waypoints.

**Trails** (official lengths; the Kurvimeter polyline is built to equal them):

| Leg | km | Status | Ascent (direction of travel) | Minutes |
|---|---|---|---|---|
| A–B Lärchenweg | 1.2 | open | +120 | **48** |
| B–C Hochjochsteig | 1.0 | **closed** | — | — |
| B–D Jochweg | 0.9 | open | +60 | **30** |
| D–F Murmelgrundweg | 1.6 | open | −200 (0) | **32** |
| A–G Grauer Steig | 2.0 | **technical T4** | +350 | (110) |
| G–F Grauer Steig Abstieg | 1.2 | **technical T4** | — | (24) |
| B–H Waldweg (forest) | 1.0 | open | −50 (0) | **20** |
| H–F Waldweg am Bachgraben (forest) | 2.6 | open | −90 (0) | **52** |
| B–A (return) | 1.2 | open | 0 | 24 |

**Valid routes** (the graph allows exactly two beginner-legal simple paths):
- **Col route A–B–D–F**: 3.7 km, +180 m, 110 min, arrival **15:50** with no breaks.
- **Forest route A–B–H–F**: 4.8 km, +120 m, 120 min, arrival **16:00** with no breaks.
- A–G–F is T4 and rejected because beginners are present. B–C is closed.

**Breaks.** Allowed only at intermediate waypoints (B, D or H), each 0, 10 or 20 min.

**Exposure rule (plan).** A waypoint is exposed if its height is above 1600 m (C, D, G). Departure from an exposed point must be at or before forecast − buffer = 15:45 − 15 = **15:30**. On the col route the arrival at D is 15:18 + break at B, so the total break at B and D must be **≤ 10 min**:
- B10 or D10 gives 15:28.
- 20 total gives 15:38 and is rejected.

**Deadline.** Arrival at F must be ≤ 16:45.

**Storm update.** Storm at 15:30 above 1600 m, buffer 15 min.

**Arrival at B.** Always 14:48 (14:00 + 48), because breaks at B are taken after arrival.

**Chocolate strike.** If the planned total break is 0, a 10-minute break is forced at B in the decision phase.

**Turnaround.** Latest = 15:30 − 15 − 30 (B→D) = **14:45**.
- Accepted window: **14:30–14:47** (latest −15 min "extra safety margin" to latest +2 min rounding).
- Classification of other answers:
  - < 14:30 → "early";
  - within ±2 of 15:15 → "walk" (forgot the climb);
  - within ±2 of 15:00 → "buffer" (forgot the buffer);
  - otherwise → "late".
- Time formats accepted: "14:45", "14.45", "1445", "14h45".

**Decision phase timetable** (starting 14:48):
- Break at B: carried over from the plan, or 10 forced by the chocolate strike.
- Choosing H sets a cheese stop at H equal to the planned H break, or 10 min if none was planned.
- Arrival at F via H = 16:00 + break at B + break at H, which gives a range of **16:10–16:40**.
- Via D, the arrival at D is 15:18 + break at B, always later than 15:15 (= 15:30 − 15). Therefore D is **always** lightning, regardless of the turnaround typed.

**Card tolerances.** Minutes ±2. km ±0.05 (km are auto-filled).

**DIN 33466 fun extra** (display only): 4 km/h, 300 m/h up, 500 m/h down; leg time = the larger of horizontal and vertical time + half of the smaller. Col route 88.5 min ("1:29 h", 22 min faster). Forest route 95.4 min ("1:35 h", 25 min faster).

**Persistence.** Stage, route, minute inputs, breaks, measurements, ruler, decision, radio-seen flag and fail count are kept per mission. The language is kept separately.

### Win condition and validation
Evidence: `{ route, legs: [{km, minutes}], pauses, decision: { turnaround, next, pauses } }`. `validate.ts` → `checkAll` re-runs everything from map data. The first problem found is returned as a German text (`i18n.ts` holds DE and EN versions of every reason). Order of checks and reason categories (DE, with EN in brackets):

1. Plan evidence present: "Kein Expeditionsplan eingereicht." [No expedition plan submitted.]
2. **Route**:
   - unknown points: "Route enthält unbekannte Punkte." [The route contains unknown points.]
   - fewer than 2 points: "Eine Route braucht mindestens zwei Punkte." [A route needs at least two points.]
   - start ≠ A: "Die Tour beginnt am Parkplatz Wiesenboden (A)." [The tour starts at Wiesenboden car park (A).]
   - end ≠ F: "Das Ziel ist die Talhütte Murmelgrund (F)." [The goal is the Murmelgrund valley hut (F).]
   - point visited twice: "Die Route besucht einen Punkt doppelt — Umwege kosten Tageslicht." [The route visits a point twice — detours cost daylight.]
   - no trail between two points: "Zwischen zwei Punkten der Route gibt es keinen Weg." [Two points of the route are not connected by a trail.]
   - closed trail: "B–C ist GESPERRT. Ein Stein so groß wie ein Kühlschrank hat das bereits entschieden." [B–C is CLOSED. A rock the size of a fridge has already decided that.]
   - T4 trail: "A–G ist T4 mit Drahtseil. 2 Anfänger in Turnschuhen am Drahtseil? Die Kommission verschluckt sich am Kaffee. NICHT ZULÄSSIG." [A–G is T4 with fixed cables. 2 beginners in trainers on a via ferrata? The board chokes on its coffee. NOT PERMITTED.]
3. **Route card**:
   - row count mismatch: "Die Marschtabelle passt nicht zur Route." [The route card does not match the route.]
   - km wrong: "Zeile A→B: Distanz stimmt nicht — 📏 Weg auf der Karte messen." [Row A→B: distance is off — measure the trail on the map.]
   - minutes wrong: "Zeile A→B: Gehzeit passt nicht zur Prüfungsformel (Aufstieg mitgerechnet? Abstieg zählt 0)." [Row A→B: time does not match the exam formula (ascent included? descent counts 0).]
4. **Breaks** not at intermediate points or not 0, 10 or 20: "Pausen nur an Zwischenpunkten: 0, 10 oder 20 min." [Breaks only at intermediate points: 0, 10 or 20 min.]
5. **Exposure vs forecast**: "Ihr verlasst D (über 1600 m) erst um 15:38. Gewitter ab 15:45, Puffer 15 min — Pausen-Panorama mit Blitz? Kürzere Pause oder andere Route." [You leave D (above 1600 m) only at 15:38. Storm from 15:45, 15 min buffer — a break with a lightning panorama? Shorter break or another route.]
6. **Deadline**: "Ankunft {t} — nach 16:45. Das Abendessen wartet nicht." [Arrival {t} — after 16:45. Dinner does not wait.]
7. **Decision**:
   - invalid or missing next: "Keine gültige Entscheidung an Kreuzung B." [No valid decision at junction B.]
   - invalid break: same "Pausen nur an Zwischenpunkten…" text as step 4.
   - C: closed (text as in step 2).
   - A: "back" (the car-park text above).
   - D: lightning (the text above).
   - missing turnaround: "Umkehrzeit fehlt…" (text above).
   - wrong turnaround: "Richtige Richtung, falsche Begründung: …" (text above).
   - late arrival: "Ankunft {t} — die Knödel sind kalt. Weniger Pause, mehr Gehen." [Arrival {t} — the dumplings are cold. Less break, more walking.]

**Success** requires all of the following:
- a valid route (col or forest) with correct minutes (±2),
- legal breaks that keep the group off D by 15:30 and arrive by 16:45,
- next = H,
- turnaround between 14:30 and 14:47,
- arrival ≤ 16:45.

### Hints (verbatim)
1. "Two beginner-safe routes: over the col (A–B–D–F, shorter, but D sits above the 1600 m storm line) or the forest trail via the Alm (A–B–H–F, longer, stays low). Closed and T4 trails are out. The km are measured for you; leg time = km ÷ 3 × 60 + ascent ÷ 300 × 60, descents count 0 (heights are printed next to each point)."
2. "Leg times: A–B 48 · B–D 30 · D–F 32 (→ 15:50) or B–H 20 · H–F 52 (→ 16:00). On the col route you must be off D by 15:30 (15:45 − 15 min buffer), so at most 10 min of breaks before D. After the radio at B, work backwards: off the col 15 min before the new storm time, minus the climb B→D."
3. "Turnaround = 15:30 − 15 − 30 = 14:45 (a few minutes earlier for extra margin is also accepted). You reach B at 14:48 — too late for the col. Enter 14:45, take the forest trail to Alm H (open), then on to F."

(The hints are English-only. They come from the shell, not from the in-game DE/EN dictionary.)

### Exact winning walkthrough
1. BEGIN MISSION. (Optional: tap the compass rose top-right on the map 3× for English.)
2. Tab **Auftrag**: press "Auftrag verstanden — Karte öffnen ▶".
3. With 🧭 ROUTE active, tap **A, B, D, F** on the map. The km show 1,2 / 0,9 / 1,6.
4. Type the minutes **48**, **30**, **32**. "Deine Ankunft F" shows 15:50.
5. Breaks: leave all at 0, or set **10′ at B** (the organizer path). Do **not** set 20 at B or D.
6. Press "Plan der Kommission vorlegen ▶". It is approved ("Ankunft … 15:50" with no breaks, 16:00 with B10). Press "Abmarsch! 🥾".
7. The group walks to B. In the radio modal press "Verstanden — Lage beurteilen".
8. Type **14:45** in the Umkehrzeit field. Choose **↘ Alm H** on the signpost or the map. Press "Entscheidung treffen ▶".
9. The walk animates to F (arrival 16:20 with B10; 16:20 with no breaks because of the chocolate strike plus the cheese stop). Press "Prüfungsprotokoll unterschreiben ✍". The reward screen appears.

Alternative from step 3: route **A, B, H, F** with **48, 20, 52**, any breaks. It is approved at 16:00 or later. Steps 7–9 are identical.

The Playwright solver additionally demonstrates the language toggle and several wrong paths:
- A–G–F rejected ("T4").
- B20 rejected ("15:38").
- At B, turnaround 15:15 + Joch D gives lightning; then retry.
- Alm H with 15:15 gives the "VERLASSEN" reasoning rejection.
- −5 six times brings the field to 14:45, which passes.

### Other valid solutions / common wrong paths
- **Valid**:
  - Either route.
  - Any break combination on the forest route. The maximum is B20 + H20, arriving at 16:40.
  - On the col route, at most 10 min total across B and D.
  - Turnaround anywhere from 14:30 to 14:47.
  - Minutes ±2 (e.g. 47–50 for A–B).
- **Wrong paths and their feedback**:
  - Taking the shortest-looking T4 route via G: rejected, plus the marmot meme.
  - Adding B–C: "GESPERRT … Kühlschrank".
  - Forgetting that descents count 0, e.g. adding descent time to D–F: the minutes cell turns red.
  - Ignoring the ascent on A–B: typing 24 instead of 48.
  - A 20-minute break before the col: "Pausen-Panorama mit Blitz?" rejection.
  - At B, pushing on to the col: lightning failure, retry at B.
  - Retreating to the car park: the marmot eats dinner.
  - Picking H with turnaround 15:15 (forgot the climb), 15:00 (forgot the buffer), 15:30 or similar (late), or < 14:30 (too early): "Richtige Richtung, falsche Begründung".

### Optional AI (Claude) behaviour, if any
None. There is no `/api/dmitrii` route. All logic is deterministic.

### Side gags / decorative extras
- The marmot runs through the whole mission (car-park note, complaint meme, whistles on pass or fail, "is not part of the group").
- The beginners' mood emoji and the chocolate strike.
- Cheese at the Alm.
- The DIN 33466 "fun fact" after plan approval.
- Lightning and a dark overlay on the map during a failed col attempt.
- The animated group marker with a live clock.
- Hut status badges.
- The hidden English mode with its toast "the commission pretends not to notice".
- Victory line (shell): "Prüfung bestanden. Everyone is home before dark, including the marmot." ("Exam passed.")

### Known limitations, placeholders, open questions for the reviewer
- **The decision at B is fixed for every plan.** Every plan arrives at B at 14:48, so the turnaround answer and the "go to H" decision are always the same. Choosing D always produces lightning, even with no break at B and a correct 14:45 turnaround, because the group is already past 14:45 when it arrives. The turnaround input is purely a reasoning check. It never changes the outcome of choosing D. This is intentional per SOLUTION.md ("3 minutes too late for the col"), but a player might reasonably expect a correct turnaround plus an immediate start to the col to be allowed.
- **The km auto-fill removes the map-reading component** for the km column. The player only computes the minutes. The 📏 MESSEN tool is optional and mostly decorative for comparing trails.
- **Some checks are unreachable through the UI.** "Deadline late" (plan) and "lateEvent" (decision) cannot occur: the maximum arrival is 16:40 on the forest route with B20 + H20, and the col route maxes out at 16:10. The 16:45 deadline therefore never binds. Only the storm buffer rule constrains breaks.
- **Breaks in the decision phase are not player-controlled.** The UI sets a 10-minute cheese stop at H (or the planned H break) automatically. The evidence format allows other values (0/10/20 at B or H), but the UI never exposes them.
- **The German-first presentation** may slow non-German speakers. The English toggle is hidden on purpose, with no on-screen affordance. The shell's validation reason is always German, even in English mode. The in-mission verdict box shows the selected language.
- **The turnaround window is asymmetric:** 15 minutes early to 2 minutes late. Answers between 14:48 and about 14:58 fall into the generic "zu spät" bucket.
- **No tutorial modal.** The mission relies on the briefing tab. Unlike the other missions, it has no "How to play" button.
