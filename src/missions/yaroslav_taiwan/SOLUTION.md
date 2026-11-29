# YAROSLAV (Taiwan) — The Missing Film · ORGANIZER ONLY

The director's notes (Traditional Chinese in simple wording, tap-a-word pinyin; 4 "☕ patience" English glosses,
**+3 cups per revealed shell hint** so a stuck player is never blocked — 2 hints cover all 10 glossable words):
```
路線: 從二號出口出去，右轉。/ 經過夜市。/ 到廟，左轉。/ 不要經過珍珠奶茶店！導演會停下來買。/ 最後到攝影棚。
剪輯: 第一個鏡頭：二號出口，兩秒。/ 夜市：用淡入。從第三秒開始，用四秒。/ 廟：用甩鏡，兩秒半。/
      攝影棚：直接切，三秒。/ 不要用星星特效！永遠不要。
```
Translation:
- Route: leave by **exit 2**, turn **right**, pass the **night market**; at the **temple turn left**;
  never pass the **bubble-tea shop** (the director would stop to buy one); end at the **film studio**.
- Edit: shot 1 exit 2, **2 s**; night market with **淡入 = Cross Dissolve**, starting at **3 s**, **4 s** long;
  temple with **甩鏡 = Whip Pan**, **2.5 s**; studio **直接切 = Cut**, **3 s**. **Never the star effect (Star Wipe).**
  The transition menu shows the Chinese word next to each effect, so matching is possible without translating.

## Winning actions
1. **SCOUT** page — tap on the map: **exit 2** (green "2") → corner below it → **夜市** (night market) →
   **星光廟** corner (temple) → corner to the right → **攝影棚** (studio). Status shows "ROUTE LOCKED ✓" and a green "Test walk OK" banner (a wrong route ending at the studio shows the funny failure reason immediately).
   (Node ids: E2 → a22 → market → a32 → a33 → studio.)
2. **EDIT** page — put on V1 in this order (tap ＋ on the tile; or tap the tile = preview + "armed", then tap a ⤓ slot
   on the timeline; or drag; reorder with drag or Inspector "◀ Move / Move ▶"):
   1. `A001_C018.mov` (exit 2 sign) 2. `A001_C021.mov` (night market) 3. `A003_C009.mov` (temple) 4. `B004_C001.mov` (studio).
   Decoys: `A001_C017.mov` (exit 1) and `A002_C003.mov` (bubble tea).
3. Trim — tap a clip, then in the Inspector type **LENGTH** (keeps IN) and, for the market, **IN** (keeps the length,
   "slip"); ± buttons and OUT also work; the selected clip has big yellow [ ] drag handles. Tolerance ±0.3 s.
   **Timecodes are source-clip seconds**: 從第三秒開始 = IN 3.0 s = source timecode 00:00:03:00 (the
   inspector shows "src 00:00:03:00"; an English "script supervisor" note under 剪輯 says so; the thumb over
   the lens disappears exactly at 3.0 s).
   - exit 2: IN 0 → OUT 2.0
   - market: **IN 3.0** → OUT 7.0 (LENGTH 4, IN 3 — either order)
   - temple: any 2.5 s (e.g. 0 → 2.5)
   - studio: any 3.0 s (e.g. 0 → 3.0)
4. Transitions (tap the ● between clips): 1→2 **淡入 Cross Dissolve**, 2→3 **甩鏡 Whip Pan**, 3→4 **直接切 Cut**.
5. ▶ to preview (optional) → **DELIVER** → 🚀 **EXPORT FILM** (≈1 s render) → premiere plays (runway ending; "Skip to the ending ⏭") →
   **🏆 SUBMIT TO FESTIVAL**.

## Wrong paths (render fails at a random % with the reason)
- Exit 1/3/4 → "left the station through the wrong exit". Exit 2 then north → "turned the wrong way".
- Route through 珍珠奶茶 → "Production halted for 40 minutes". Skipping market/temple, or temple before market → specific message.
- Not turning left at the temple → "At the temple the crew did not turn the way the notes say".
- Decoy clip / wrong order → "Shot N is not the shot the director's notes describe".
- Extra or missing clips → "footage the notes never asked for" / "missing shots".
- Wrong lengths → "Shot N has the wrong length"; market not starting at 3 s → "check the in-point".
- Star Wipe anywhere → "The director has fainted." Other wrong transitions → "Transition N … is not what the notes ask for".

## Footage
No real clips ship. Every clip is a drawn, animated "RECOVERED STORYBOARD" frame (label in the corner) with a large
identifying sign: big **1 / 2 號出口** on the escalator clips, **夜市** stall sign, **星光廟** plaque, **攝影棚** sign,
**珍珠奶茶** shop sign. Optional real files `/media/missions/yaroslav_taiwan/clip-<n>.mp4` (n = bin order 1–6) replace them.

## Fastest path (~2.5 min if you know it)
Map: 2, below, 夜市, 星光廟, right, 攝影棚 → Edit: ＋ on 2號出口, 夜市, 星光廟, 攝影棚 → each shot LENGTH 2 / 4 / 2.5 / 3,
shot 2 IN 3 → ● 1: 淡入, ● 2: 甩鏡 → Deliver → Export → Skip → Submit.
