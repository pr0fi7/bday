# ORGANIZER GUIDE — contains every solution. Do not show players.

## Flow of the evening
1. **Host laptop → TV:** open `/host`, press **START PARTY SESSION**. The narrator (ARCHIVIST-9000)
   explains: the AI concluded the Subject "did everything by himself", but nine influence records are corrupted.
2. **Friends join** with the QR / LAN URL and the 4-letter code, then pick their own mission in `/play`.
   They can play simultaneously; others may help. Each mission is designed for ~5 minutes (design estimate, not
   human-tested). Hints unlock over time, and after ~4 min a **Guided finish** button lists the steps.
3. Each finished mission shows: **fragment letter, grid position, a reward clue, a completion code**.
   With sync on, the host receives it automatically; otherwise type the completion code on the host.
4. On the host, the recovered fragments are dragged/filed into the **3×3 grid** (positions are on the reward screens;
   Dmytrii's reward explains the reading order).
5. **Decrypt** (instruction comes from Borys's reward): Caesar shift −3.
6. **Vault** (rule comes from Olha's reward): corners → A=1…Z=26 → last digit.
7. **Finale:** reveal ("there was never an AI — he built this to thank you"), group message, appreciation cards,
   song with timed lyrics, group video.

## Final cipher
|        | Col 1 | Col 2 | Col 3 |
|---|---|---|---|
| Row 1 | **B** Yaroslav (Taiwan) | **R** Dmytrii | **X** Maksym |
| Row 2 | **P** Borys | **D** Olha | **W** Yaro (trader) |
| Row 3 | **W** Valeriia | **H** Myro | **U** Liia |

`BRXPDWWHU` → shift −3 → **`YOUMATTER`** → message **YOU MATTER**.

Vault: corners in reading order Y U T R → 25 21 20 18 → last digits → **`5108`**.

Organizer PIN for `/admin`: **2911** (`src/content/story.ts`).

## Mission solutions (exact winning actions)
| Mission | Game | Solution |
|---|---|---|
| Olha — The Investment Committee | Due-diligence data room, worksheet, evidence findings, term sheet | [SOLUTION](../src/missions/olya/SOLUTION.md) — invest €100k in RouteSage at €900k pre → 10 % |
| Dmytrii — The Mountain Leader Exam (Bergführer-Prüfung) | German topo map, Kurvimeter, time plan, weather reassessment | [SOLUTION](../src/missions/dmitrii/SOLUTION.md) — A→B→D→F, 3.7 km, +180 m, 110 min, arrive 15:50 |
| Yaro — Market Crash | Real 2025 price replay with leverage: $10,000 → **$11,000** at any close wins, a close under **$8,000** busts. Optional **Hard mode** = +25% ($12,500). Risk Desk fallback | [SOLUTION](../src/missions/yaroslav_trader/SOLUTION.md) |
| Borys — NORA | Prompt-injection chatbot, 3 levels | [SOLUTION](../src/missions/borys/SOLUTION.md) |
| Yaroslav — The Missing Film | Chinese directions → map route → NLE timeline edit | [SOLUTION](../src/missions/yaroslav_taiwan/SOLUTION.md) |
| Liia — The Keeper of Memories | Apartment search with Benjamin the corgi, «Что? Где? Когда?» round table, map pins, timeline | [SOLUTION](../src/missions/liya/SOLUTION.md) |
| Valeriia — The Witcheress of the Nile | Tennis duel, apple-pie riddle, raven letter (Grand Rotana) | [SOLUTION](../src/missions/valeria/SOLUTION.md) |
| Myro — The Final Rally | Rotation/overlap tactics board + timing rally | [SOLUTION](../src/missions/myroslav/SOLUTION.md) |
| Maksym — The Council of Nine | Stakeholder negotiation, budget tokens, vote | [SOLUTION](../src/missions/maxim/SOLUTION.md) |

## Organizer controls
- `/admin` (PIN): open any mission, force-complete / un-complete single missions, simulate all 9, place fragments,
  reset everything (also resets every synced device), test the finale, read all hints, media readiness check.
- Inside a mission (organizer mode unlocked on that device): red **GM SKIP** in the header.
- Every mission: 💡 three progressive hints, ↺ Restart.
- Yaro's Market Crash: after 3 genuine failed runs the Risk Desk alternative challenge unlocks. Hard mode (+25%) is optional and off by default.

## Names and personal content
- Display names: Olha, Dmytrii, Yaro (the trader), Borys, Yaroslav (Taiwan / Chinese / film / modeling), Liia,
  Valeriia, Myro, Maksym. Yaro and Yaroslav are two different people: never swap their stories.
  The internal ids (`olya`, `dmitrii`, `liya`, …) and completion-code prefixes (`OLYA-`, `DIMA-`, `LIYA-`, …) keep
  the old spelling on purpose, because codes and proofs depend on them. Players only see the prefixes in completion codes.
- Appreciation messages for all nine are in `src/content/friends.ts` and appear only in the finale.
- Liia's mission uses four real memories: the bicycle trip to Zolote Runo in Kurakhove (~2016), the Ardennes with
  Benjamin the corgi (October 2024), the Camino de Santiago (summer 2025) and Paris by car for New Year 2025–2026.
  Photos and video are in `public/media/missions/liya/` (Ardennes, Camino ×2 + video, Paris ×2). There is no Kurakhove photo.
- No recorded audio or video was changed during the name pass. Watch `public/media/missions/liya/camino-coast.mp4`
  once in case it says or shows an outdated name.
