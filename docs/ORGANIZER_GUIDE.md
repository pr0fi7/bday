# ORGANIZER GUIDE — contains every solution. Do not show players.

## Flow of the evening
1. **Host laptop → TV:** open `/host`, press **START PARTY SESSION**. The narrator (ARCHIVIST-9000)
   explains: the AI concluded the Subject "did everything by himself", but nine influence records are corrupted.
2. **Friends join** with the QR / LAN URL and the 4-letter code, then pick their own mission in `/play`.
   They can play simultaneously; others may help. Each mission takes ~5–10 minutes.
3. Each finished mission shows: **fragment letter, grid position, a reward clue, a completion code**.
   With sync on, the host receives it automatically; otherwise type the completion code on the host.
4. On the host, the recovered fragments are dragged/filed into the **3×3 grid** (positions are on the reward screens;
   Dmitrii's reward explains the reading order).
5. **Decrypt** (instruction comes from Borys's reward): Caesar shift −3.
6. **Vault** (rule comes from Olya's reward): corners → A=1…Z=26 → last digit.
7. **Finale:** reveal ("there was never an AI — he built this to thank you"), group message, appreciation cards,
   song with timed lyrics, group video.

## Final cipher
|        | Col 1 | Col 2 | Col 3 |
|---|---|---|---|
| Row 1 | **B** Yaroslav (Taiwan) | **R** Dmitrii | **X** Maxim |
| Row 2 | **P** Borys | **D** Olya | **W** Yaroslav (Trader) |
| Row 3 | **W** Valeria | **H** Myroslav | **U** Liya |

`BRXPDWWHU` → shift −3 → **`YOUMATTER`** → message **YOU MATTER**.

Vault: corners in reading order Y U T R → 25 21 20 18 → last digits → **`5108`**.

Organizer PIN for `/admin`: **2911** (`src/content/story.ts`).

## Mission solutions (exact winning actions)
| Mission | Game | Solution |
|---|---|---|
| Olya — The Investment Committee | Due-diligence data room, worksheet, evidence findings, term sheet | [SOLUTION](../src/missions/olya/SOLUTION.md) — invest €100k in RouteSage at €900k pre → 10 % |
| Dmitrii — Bergführer-Prüfung | German topo map, Kurvimeter, time plan, weather reassessment | [SOLUTION](../src/missions/dmitrii/SOLUTION.md) — A→B→D→F, 3.7 km, +180 m, 110 min, arrive 15:50 |
| Yaroslav (Trader) — Market Crash | Historical 2025 replay terminal / Risk Desk fallback | [SOLUTION](../src/missions/yaroslav_trader/SOLUTION.md) |
| Borys — NORA | Prompt-injection chatbot, 3 levels | [SOLUTION](../src/missions/borys/SOLUTION.md) |
| Yaroslav (Taiwan) — The Missing Film | Chinese directions → map route → NLE timeline edit | [SOLUTION](../src/missions/yaroslav_taiwan/SOLUTION.md) |
| Liya — The Keeper of Memories | Apartment scavenger hunt, riddles, map pins, timeline | [SOLUTION](../src/missions/liya/SOLUTION.md) |
| Valeria — The Impossible Check-in | Property-ops dashboard, scheduling, free-text guest chat | [SOLUTION](../src/missions/valeria/SOLUTION.md) |
| Myroslav — The Final Rally | Rotation/overlap tactics board + timing rally | [SOLUTION](../src/missions/myroslav/SOLUTION.md) |
| Maxim — The Council of Nine | Stakeholder negotiation, budget tokens, vote | [SOLUTION](../src/missions/maxim/SOLUTION.md) |

## Organizer controls
- `/admin` (PIN): open any mission, force-complete / un-complete single missions, simulate all 9, place fragments,
  reset everything (also resets every synced device), test the finale, read all hints, media readiness check.
- Inside a mission (organizer mode unlocked on that device): red **GM SKIP** in the header.
- Every mission: 💡 three progressive hints, ↺ Restart.
- Trader: after 3 genuine failed runs the Risk Desk alternative challenge unlocks.
