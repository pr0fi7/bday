## 5. The Missing Film — Yaroslav (Taiwan) (`yaroslav_taiwan`)

**Who this is for.** Yaroslav. Profile from `src/content/friends.ts`: identity theme "Originality, creativity and the courage to pursue unconventional goals." Dossier: "Clearance: CREATIVE DIRECTOR. Speaks Chinese. Owns at least one dramatic coat." The appreciation text mentions Taiwan, learning Chinese, film and his startup. The game fits him because it is in-world Traditional Chinese (as used in Taiwan), set in a Taipei-like neighbourhood (night market, temple, bubble-tea shop, 7-ELEVEN), and is a mini video-editing task; the ending is a slow-motion runway reel (a nod to the "dramatic coat" / modelling joke; victory line "EXPORT COMPLETE. A modelling agency has called. Twice.").

**Concept in one paragraph.** "Corrupted footage from Taipei." The player recovers a lost film using the director's handwritten notes (導演筆記) written only in Traditional Chinese. Stage 1 (SCOUT): draw the crew's walking route on a street map according to the 路線 (route) notes. Stage 2 (EDIT): in a mock non-linear editor ("DaVinchenko Resolve™ Free Trial (day 9,412)", project `失落的影片.prproj`) choose the right clips from a 6-clip media bin (2 decoys), order, trim and set transitions according to the 剪輯 (edit) notes. Stage 3 (DELIVER): export; a fake render farm re-checks everything and either fails with a funny reason or plays a "world premiere" that ends in unexpected runway footage. Visual identity: dark editing-suite UI with accent `#ff4d6d`; notes on a cream paper card ("RECOVERED · 87% CORRUPT"); all footage is animated SVG placeholders (real mp4s optional).

Shell intro: title "The Missing Film", "Assigned to: Yaroslav (Taiwan)", damaged-record line "RECORD DAMAGED: AI believes all creativity was produced by a default template.", opening-video fallback text "FOOTAGE CORRUPTED. The AI tried to edit it in Paint. Please help.", tagline "Corrupted footage from Taipei. Director's notes in 繁體中文.", button "BEGIN MISSION ▶".

**Target time / difficulty.** No timer. Someone who reads Chinese and has used an editor: about 5–8 minutes. Non-reader with a helper: 10–15 minutes (pinyin is free, 4 English glosses are available, the transition menu shows the Chinese name of every effect so 淡入/甩鏡/直接切 can be matched visually, and the hints are near-complete). "Aha" moments: (1) "右轉" after the exit is relative to the green facing arrow of the exit, not to screen north; (2) the bin's camera file names are meaningless, so clips must be previewed — exit 1 vs exit 2 differ only in the number on the sign; (3) 從第三秒開始 means the night-market clip's IN point is 3.0 s — the first 3 seconds of that clip are covered by the camera operator's thumb ("[LENS OBSTRUCTED]"); (4) the studio clip has a boom mic dropping in after ~3.8 s, which the 3-second trim removes.

### Player flow, step by step

**Persistent chrome.**
- Title bar: "◆ 失落的影片.prproj — DaVinchenko Resolve™ Free Trial (day 9,412)" (subtitle hidden on phones), right side "📍 route —" / "📍 route ✖" / "📍 route ✓" and "🎞 n shots".
- Objective banner (verbatim):
  - "1/3 SCOUT  Read 路線 in the director's notes and tap the walk on the map, from the metro exit to the 攝影棚."
  - "2/3 EDIT  Build the film the 剪輯 notes describe: right shots, in order, trimmed, with the right transitions."
  - "3/3 DELIVER  Export. The render farm checks everything against the notes."
- Fixed bottom page bar (DaVinci-style): "🗺 Scout", "✂ Edit", "🚀 Deliver". Pages can be visited freely in any order; nothing is gated.

**Director's notes card (shown on Scout and Edit).** Header "導演筆記 ·《失落的影片》" (Director's notes · "The Lost Film"), stamp "RECOVERED · 87% CORRUPT", toggle "拼音 ON/OFF" (shows pinyin as ruby text above every word), patience meter "patience ☕☕☕☕". Sections "路線 · ROUTE" (numbered) and "剪輯 · EDIT" (bulleted; on the Scout page labelled "(for later)" and dimmed; on the Edit page the route section is collapsed: "▸ (done — tap to show)"). Signature "— 導演 (signature smudged by bubble tea)". The last edit line is printed in bold red.

Text of the notes (verbatim Chinese, pinyin from the game data, English translation written for this document — the game itself only offers 4 single-word glosses):

| # | Chinese (verbatim) | Pinyin (per word, as in data) | English |
|---|---|---|---|
| Route 1 | 從二號出口出去，右轉。 | cóng · èr hào chūkǒu · chūqù · yòu zhuǎn | Leave through Exit 2 and turn right. |
| Route 2 | 經過夜市。 | jīngguò · yèshì | Pass the night market. |
| Route 3 | 到廟，左轉。 | dào · miào · zuǒ zhuǎn | At the temple, turn left. |
| Route 4 | 不要經過珍珠奶茶店！導演會停下來買。 | búyào · jīngguò · zhēnzhū nǎichá diàn · dǎoyǎn · huì · tíng xiàlái · mǎi | Do not pass the bubble-tea shop! The director will stop to buy one. |
| Route 5 | 最後到攝影棚。 | zuìhòu · dào · shèyǐngpéng | Finally, arrive at the film studio. |
| Edit 1 | 第一個鏡頭：二號出口，兩秒。 | dì yī ge · jìngtóu · èr hào chūkǒu · liǎng miǎo | First shot: Exit 2, two seconds. |
| Edit 2 | 夜市：用淡入。從第三秒開始，用四秒。 | yèshì · yòng · dànrù · cóng · dì sān miǎo · kāishǐ · yòng · sì miǎo | Night market: use a fade-in (dissolve). Start from second 3, use four seconds. |
| Edit 3 | 廟：用甩鏡，兩秒半。 | miào · yòng · shuǎi jìng · liǎng miǎo bàn | Temple: use a whip pan, two and a half seconds. |
| Edit 4 | 攝影棚：直接切，三秒。 | shèyǐngpéng · zhíjiē qiē · sān miǎo | Studio: straight cut, three seconds. |
| Edit 5 (red) | 不要用星星特效！永遠不要。 | búyào · yòng · xīngxing · tèxiào · yǒngyuǎn búyào | Don't use the star effect! Never ever. |

**Word helper / coffee mechanic.** Every word (not punctuation) is a button. Tapping it shows it in the dictionary strip with its pinyin (always free). Words with an English gloss have a red dotted underline; for them the strip shows "☕ Ask the director". Each ask costs one cup; there are 4 cups (`PATIENCE = 4`) for 10 glossable words. The 10 glossable words and glosses: 經過 "to pass by", 攝影棚 "film studio", 導演 "the director", 停下來 "to stop", 鏡頭 "shot (camera shot)", 淡入 "fade in (cross dissolve)", 甩鏡 "whip pan (swing the camera fast)", 直接切 "cut straight in (hard cut)", 特效 "special effect", 永遠不要 "never ever". Bought glosses persist (shown as "= <gloss>" and a ✓ superscript on the word). Non-glossable words show "everyday word — you lived in Taipei, you got this". Placeholder before any tap: "Tap any word for its pinyin. Red-dotted words can be translated — costs ☕." With 0 cups, asking shows a random refusal: "導演：自己讀！ (\"Read it yourself!\")", "The director is sipping bubble tea and ignoring you.", or "沒有了。 The patience jar is empty." Pinyin toggle state and glosses are persisted.

#### Stage 1 — SCOUT (map)

Screen: panel "Location Scout · 星光站 area map" with an SVG map (viewBox 410×355) beside the notes panel (desktop: map + 360 px notes column; phone: stacked). The map is a 4×4 grid of intersections forming 3×3 city blocks. Decorative blocks: 公園 (park, top-left), 銀行 (bank, top-right), 學校 (school, bottom-left), 星光站 (Xingguang station, centre, with a metro "M"). Street names 民生路, 廟口街, 中山路. A compass "北" (north) points up. Clickable nodes:
- 16 intersections (`a00`…`a33`; grey dots; the temple sits on corner `a32`, drawn as a red label "星光廟").
- 4 metro exits around the station block, green squares numbered 1–4 with a green arrow showing the facing direction when you walk out: exit 1 (top street, faces north), exit 2 (right street, faces east), exit 3 (bottom street, faces south), exit 4 (left street, faces west).
- Mid-street landmarks: 夜市 night market (orange, on the street below the station-block's right corner, between `a22` and `a32`), 攝影棚 studio (purple, between `a23` and `a33`), 珍珠奶茶 bubble tea (brown, between `a22` and `a23`), 7-ELEVEN (green, between `a12` and `a13`; decorative, allowed).

Controls (tap/click on both desktop and phone):
- First tap must be a metro exit (tapping anything else does nothing).
- Then tap adjacent points along streets; valid next points pulse. A node can't be visited twice; nothing can be added after the studio.
- Tapping the last point again removes it; "↶ Undo" removes the last point; "Clear" empties the route. Tapping an exit that can't extend the route restarts the route at that exit.
- Status line: "SCOUT: tap a metro exit to start the walk" → "Walking… n waypoints — tap the next street point" → on reaching the studio either "ROUTE LOCKED ✓ · n waypoints" or "✖ The director disagrees — see below".
- On reaching the studio, an immediate verdict banner: success "🎬 Test walk OK. The crew reached the 攝影棚 without a single bubble tea. On to the edit ✂" (green), or failure "🎬 Test walk failed: <reason> Tap ↶ Undo or Clear and re-read 路線." (red), reasons as in the route rules below.
- Footnote: "Arrows show which way you face when walking out of each exit. Tap the last point again to step back."
- Button under the notes: "Continue to EDIT ✂" (always enabled; becomes "Route approved — continue to EDIT ✂" and pulses when the route is valid).

#### Stage 2 — EDIT (timeline)

Layout: desktop = three columns (Media Bin 260 px | Viewer | Inspector + Notes 320 px) with the timeline spanning the bottom; phone = Viewer, then Media Bin (3-column grid), then Timeline, then Inspector and Notes, stacked.

- **Media Bin · 6 clips.** Each tile shows a thumbnail (frame at half its length; the market tile uses 4.2 s), the fake camera file name, the source length, a coloured top bar, "IN SEQ ×n" if already used, and a red "＋" (append to the end of V1). Tap the tile = open it in the Source viewer; drag the tile (more than 8 px) onto the timeline = insert at the drop position (yellow insertion line shown). Footer: "Tap = preview · drag onto V1 · ＋ = append".
- **Viewer** with "source"/"program" tabs.
  - Source: plays/scrubs the selected bin clip (range slider, 0.05 s steps, loops), "＋ V1" appends it. Title "Source · <file>".
  - Program ("Program · Sequence 01"): composited sequence with transitions; ⏮ (go to start), ▶/❚❚, timecode `00:00:SS:FF` (24 fps) "/ total", and "shot n: <file>". Empty: "NO SEQUENCE · drag clips onto V1".
  - Every frame has a camera HUD: timecode, "REC", and "CAM A" (exits, tea, studio) or "CAM B" (market, temple).
- **Timeline · Sequence 01 · <total>s** (single track V1; header hint "drag body = move · yellow edges = trim · ● = transition"). Ruler with second ticks (drag to scrub). Each clip block shows file name and "in→out · len s". Drag a clip body (>6 px) to reorder; tap to select. Drag the yellow left/right edges to trim IN/OUT. A "●" button sits on every cut between clips (shows the transition icon; grey for Cut, red for others); tap it to edit that transition. Scale: 16–90 px per second depending on width. Empty: "Drag clips here from the Media Bin (or tap ＋ on a clip)".
- **Inspector.** Empty: "Select a clip or a transition (●) on the timeline."
  - Clip selected: "Shot n · <file>", IN and OUT fields with buttons −½, −, +, +½ (±0.5 s, ±0.1 s) and a typeable number (comma accepted, commit on Enter/blur), "DURATION x.xs · source Ns", buttons "◀ Move", "Move ▶", "⇥ Playhead here", "✕ Delete".
  - Transition selected: "Transition n: shot n → shot n+1" and a radio list showing icon, Chinese name and English label: │ 直接切 Cut; ◐ 淡入 Cross Dissolve; ⇶ 甩鏡 Whip Pan; ▤ 擦除 Linear Wipe; ★ 星星特效 Star Wipe. Note: "Effects play over the first 0.5s of the incoming shot. Press ▶ to preview." Choosing one moves the playhead to 0.6 s before that cut.
- Meme interrupt the first time the timeline holds 3 clips: "📣 The client wants the logo bigger. There is no logo." (5 s).

**Clips (what the footage shows).**

| Bin file | Clip | Source length | Content (animated SVG placeholder) | Role |
|---|---|---|---|---|
| A001_C017.mov | exit1 | 5 s | Metro escalator, yellow sign "1號出口", green "出口 →" | Decoy |
| A001_C021.mov | market | 8 s | Night-market stalls 臭豆腐 / 夜市 / 雞排, lanterns, crowd; for t < 3 s a skin-coloured thumb covers the lens with "[LENS OBSTRUCTED]" | Shot 2 |
| A002_C003.mov | tea | 6 s | 珍珠奶茶 shop, three bobbing cups, the director's hand reaching in | Decoy |
| A001_C018.mov | exit2 | 5 s | Same escalator scene with sign "2號出口" | Shot 1 |
| B004_C001.mov | studio | 6 s | Studio 攝影棚 sign, softboxes switching on, clapperboard "第1場 第1鏡 / 導演: ???"; a boom mic drops into frame after 3.8 s | Shot 4 |
| A003_C009.mov | temple | 5 s | Temple with plaque "星光廟", incense smoke, slow pan | Shot 3 |

Bin order on screen: A001_C017, A001_C021, A002_C003, A001_C018, B004_C001, A003_C009.

#### Stage 3 — DELIVER

Card "DELIVER · RENDER SETTINGS": Format "H.265 · Ultra Dramatic Profile", Resolution "8K vertical (runway-ready)", Route "n waypoints → 攝影棚" / "(unfinished)" / "not scouted", Sequence "n shots · x.xs", Transitions (Chinese names joined by " · "), Attempts (export count). Button "🚀 EXPORT FILM" (disabled with an empty timeline). Note: "The render farm double-checks the whole edit against the director's notes and the scouted route."

On export (first export also fires the meme "📣 RENDER ESTIMATE: 4 hours. Just kidding. Probably."): the validator runs immediately and a render modal "RENDER QUEUE · 失落的影片_FINAL_final_v3.mp4" shows a progress bar that advances 2–6 % every 70 ms with rotating messages ("Rendering pixels by hand…", "Teaching the night market to hold still…", "Removing the camera operator's thumb (emotionally)…", "Negotiating with the bubble-tea shop about product placement…", "Asking the temple for render-farm blessings…", "Upscaling dramatic coat to 8K…", "Translating 淡入 into Ukrainian and back…", "Why is there a runway in this project file?…", "Applying 1000% slow motion to something…", "Muxing audio (it is just the director saying 'wow')…") and "ETA: n min (lie)".
- If invalid: the bar stops at a random 30–59 %, turns red: "✖ RENDER FAILED", the reason (prefixed "MAP: " or "EDIT: "), "The director re-read the notes and is staring at you.", button "Back to the map" or "Back to the edit" (navigates there).
- If valid: reaches 100 %, then (400 ms) the premiere.

**Premiere.** Full-screen "WORLD PREMIERE · 世界首映": plays the edited sequence with transitions (caption "The AI is watching. The AI is taking notes. The AI has never seen a night market."), then 8 s of bonus footage: first a banner "⚠ UNEXPECTED BONUS FOOTAGE DETECTED AFTER LAST CLIP", then a slow-motion runway walk of a silhouette in a long coat with camera flashes, title "主演: YAROSLAV" (Starring: Yaroslav) and "A FILM BY NOBODY ELSE · SLOW MOTION 1000%", laurels "OFFICIAL SELECTION 夜市國際電影節" (Night Market International Film Festival) and "BEST WALK 7-ELEVEN FILM AWARDS" (caption "Wait. This was supposed to be a travel vlog. Why is there a runway? Why is it in slow motion?"). At the end: "The AI's verdict: “This is not a template. This is a modelling audition, a travel film and a startup pitch at the same time. Nobody told him he could do that. He did it anyway.”" Buttons: "↺ Watch again", "Skip to the ending ⏭" (before the end), "Back to editor", and at the end "🏆 SUBMIT TO FESTIVAL" (submits; any rejection reason is shown in red). Success → shell reward screen with victory line "EXPORT COMPLETE. A modelling agency has called. Twice." (This mission has no `rewardClue`.)

### Rules, data and formulas

- **Map geometry** (screen coordinates, y down): intersections at x ∈ {50,150,250,350}, y ∈ {40,130,220,310}; `aRC` = row R, column C. Mid-street nodes: E1 (200,130) between a11–a12, facing (0,−1) north; E2 (250,175) between a12–a22, facing (1,0) east; E3 (200,220) between a21–a22, facing (0,1) south; E4 (150,175) between a11–a21, facing (−1,0) west; market (250,265) between a22–a32; studio (350,265) between a23–a33; tea (300,220) between a22–a23; seven (300,130) between a12–a13. Temple = landmark on a32.
- **Turn computation:** at waypoint i, incoming direction d1 = (cur − prev) (for i = 0, the exit's facing vector), outgoing d2 = (next − cur). cross = d1.x·d2.y − d1.y·d2.x; cross > 0 → right, < 0 → left, 0 → straight (dot > 0) or back.
- **Route rules (`checkRoute`, checked in this order):** array of ≥2 strings, else "No route was scouted on the map."; all ids exist, else "The route contains places that do not exist in Taipei (or anywhere)."; no repeats, else "The route walks in circles. The crew is dizzy."; consecutive nodes joined by a street, else "The route teleports between streets. Budget does not cover teleportation."; starts at E2, else "The crew left the station through the wrong exit."; first turn = right, else "Right after the exit, the crew turned the wrong way."; does not include the tea node, else "The route passes the bubble-tea shop. The director stopped. Production halted for 40 minutes."; includes market, else "The route never passes the night market."; includes the temple corner, else "The route never reaches the temple."; temple after market, else "The temple came before the night market."; turn at the temple = left, else "At the temple the crew did not turn the way the notes say."; ends at the studio, else "The route does not end at the film studio."
- Given the street graph, exactly one route satisfies all rules: E2 → a22 → market → a32 (temple) → a33 → studio.
- **Timeline maths:** each item = {clipId, in, out}; new items are in = 0, out = source length; IN ∈ [0, out − 0.5], OUT ∈ [in + 0.5, source length]; values rounded to 0.1 s. Minimum clip length 0.5 s. Transitions list length = clips − 1; new cuts default to "cut". Non-cut transitions are drawn over the first 0.5 s of the incoming shot and do not change the sequence length. Sequence length = Σ(out − in). The winning sequence is 2 + 4 + 2.5 + 3 = 11.5 s.
- **Target edit:** order [exit2, market, temple, studio]; lengths [2, 4, 2.5, 3] s with tolerance ±0.3 s; shot 2 IN = 3.0 ± 0.3 s (other shots: any IN); transitions [dissolve (淡入), whip (甩鏡), cut (直接切)]; star wipe forbidden anywhere; Linear Wipe (擦除) is not used.
- Render failure point: 30 + floor(random·30) %. Premiere bonus reel: 8 s.
- Persisted state: page, route, timeline items, transitions, interrupt flags, export count, pinyin toggle, glosses.

### Win condition and validation

Success = clicking "🏆 SUBMIT TO FESTIVAL" after a successful render, with evidence `{ route: string[], timeline: {clipId, in, out}[], transitions: string[] }`. `validate.ts` is pure and recomputes everything: first `checkRoute(route)` (failure → "MAP: <reason>", reasons listed above), then `checkEdit` (failure → "EDIT: <reason>"). Edit rejection reasons, in check order:
- "The timeline is empty. Bold artistic choice, but no."
- "Corrupted timeline item." / "Unknown clip on the timeline." / "Corrupted trim values." / "A clip is trimmed outside its source media." (in < 0, out > source length, or length < 0.5)
- "Transitions are corrupted." (wrong count or unknown id)
- "The sequence contains footage the notes never asked for." (>4 clips)
- "The sequence is missing shots — the notes describe more of the walk." (<4 clips)
- "Shot N is not the shot the director's notes describe." (wrong clip / decoy / wrong order)
- "Shot N starts at the wrong moment (check the in-point)." (shot 2 only)
- "Shot N has the wrong length (x.xs)."
- "A Star Wipe was detected. The director has fainted."
- "Transition N (between shots N and N+1) is not what the notes ask for."
- Non-object evidence: "No project file submitted."

The same validator runs at export time (to decide render success) and at submit time (by the shell).

### Hints (verbatim)

1. "Everything is in the 導演筆記: tap 拼音 for pinyin. On the map, the green arrow shows which way you face leaving each exit — 右轉/左轉 are relative to that. In the edit, preview each clip (tap it in the bin): the camera signs match the map, and the transition menu speaks Chinese too (淡入, 甩鏡, 直接切)."
2. "MAP: exit 2, turn right (south), pass the 夜市, turn left at the temple corner, end at the 攝影棚 — never past the 珍珠奶茶 shop. EDIT: Exit 2 → Night market → Temple → Studio; the 1號出口 and bubble-tea clips are decoys."
3. "Trims: Exit 2 = 2.0s; Night market IN 3.0 → OUT 7.0 (4s); Temple = 2.5s; Studio = 3.0s. Transitions: into market 淡入 Cross Dissolve, into temple 甩鏡 Whip Pan, into studio 直接切 Cut. Then DELIVER → Export."

### Exact winning walkthrough

1. SCOUT page: tap exit "2" (green square on the right side of the station block, arrow pointing east).
2. Tap the intersection directly below it (a22) — that is a right turn relative to the arrow.
3. Tap 夜市 (night market), then the 星光廟 corner (a32), then the intersection to its right (a33), then 攝影棚. Status: "ROUTE LOCKED ✓ · 6 waypoints" and "🎬 Test walk OK…".
4. Tap "Route approved — continue to EDIT ✂" (or the ✂ Edit tab).
5. Add to V1 in order (＋ buttons or drag): A001_C018.mov, A001_C021.mov, A003_C009.mov, B004_C001.mov. Fix order with drag or Inspector "◀ Move / Move ▶" if needed.
6. Trim via Inspector (select each clip): shot 1 IN 0.0 / OUT 2.0; shot 2 IN 3.0 / OUT 7.0; shot 3 IN 0.0 / OUT 2.5 (any 2.5 s); shot 4 IN 0.0 / OUT 3.0 (any 3.0 s). Tip: set OUT before IN when moving IN later, because IN is clamped to OUT − 0.5.
7. Tap ● between shots 1–2 → 淡入 Cross Dissolve; between 2–3 → 甩鏡 Whip Pan; between 3–4 → 直接切 Cut (already the default).
8. Optional: Program ▶ preview.
9. 🚀 Deliver → "🚀 EXPORT FILM" → render reaches 100 % → premiere → wait or "Skip to the ending ⏭" → "🏆 SUBMIT TO FESTIVAL" → reward screen.

Verified against `logic.ts`/`validate.ts`, `__tests__/validate.test.ts` and the Playwright solver (which also exercises pinyin, one paid gloss on 甩鏡, a real bin drag and a real trim-handle drag).

### Other valid solutions / common wrong paths

Valid variations: any trim positions for shots 1, 3, 4 as long as lengths are within ±0.3 s (e.g. exit 2 IN 1.1 / OUT 3.3 is accepted; temple IN 1.0 / OUT 3.5 is accepted); market IN 2.7–3.3 with length 3.7–4.3; building the sequence by drag, ＋ or Source "＋ V1"; inserting clips in any order and then reordering. The route has no valid alternative.

Common wrong paths and what the player sees:
- Starting at exit 1/3/4 → "The crew left the station through the wrong exit."
- Exit 2 then going up (north, a12) → "Right after the exit, the crew turned the wrong way." (Typical for players who read "right" as screen-right/up.)
- Going a22 → 珍珠奶茶 → a23 → studio → bubble-tea message.
- Going around via exit 3 / a21 / a31 to the temple → "The route never passes the night market."
- Turning right at the temple (west to a31) and walking the long way round the top of the map to the studio → "At the temple the crew did not turn the way the notes say."
- Using A001_C017 (exit 1) instead of A001_C018 or including the tea clip → "Shot N is not the shot…" or "footage the notes never asked for".
- Leaving the market IN at 0 → "Shot 2 starts at the wrong moment (check the in-point)." Interpreting 第三秒 as starting at 2.0 s also fails.
- Leaving default full lengths → "Shot 1 has the wrong length (5.0s)."
- Any ★ Star Wipe → "A Star Wipe was detected. The director has fainted." Using 擦除 Linear Wipe or wrong order of transitions → "Transition N … is not what the notes ask for."
- Map errors are visible immediately on the map; edit errors only at export (render failure).

### Optional AI (Claude) behaviour, if any

None. No `/api/yaroslav_taiwan` route; no LLM calls.

### Side gags / decorative extras

- Fake app name "DaVinchenko Resolve™ Free Trial (day 9,412)"; render file "失落的影片_FINAL_final_v3.mp4"; "ETA … (lie)".
- Clip gags: thumb over the lens on the market clip, boom mic on the studio clip, the director's hand grabbing bubble tea on the decoy clip.
- Premiere runway ending with fake festival laurels; AI verdict line.
- Two meme interrupts (3rd clip added; first export).
- Optional real footage: if `/media/missions/yaroslav_taiwan/clip-<n>.mp4` (n = 1…6 in bin order) exists and is served as video, it replaces the SVG placeholder (HEAD-probed once per clip).

### Known limitations, placeholders, open questions for the reviewer

- All footage is SVG placeholder animation; the folder `public/media/missions/yaroslav_taiwan/` does not exist in the repo, so no real clips are shipped.
- 從第三秒開始 ("start from the third second") is linguistically ambiguous (second #3 could be read as 2.0–3.0 s); the validator requires IN ≈ 3.0 s. The lens-obstruction ending at exactly 3 s is the in-game disambiguation, and hint 3 states it.
- 淡入 literally means "fade in"; the game maps it to Cross Dissolve (the gloss and the menu label make this explicit).
- The edit is only validated at export; there is no live per-shot feedback during editing (by design).
- Nothing prevents going to Edit/Deliver without a valid route; the route error then appears as a render failure ("MAP: …", "Back to the map").
- The 7-ELEVEN node, the Linear Wipe option and the "seven" street segment are pure distractors/decoration.
- Trim edges on the timeline are 12 px wide; on a 390 px phone with ~16 px per second precise dragging is hard — the Inspector ±0.1 s buttons and number fields are the practical path.
- The Exit 1 and Exit 2 clips are visually identical except for the number on the sign; the bin file names (A001_C017 vs A001_C018) are deliberately uninformative.
- SOLUTION.md calls the notes "simplified Traditional Chinese" (meaning simple wording); the script is Traditional characters throughout.
