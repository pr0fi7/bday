# WHO MADE ME WHO I AM? — The Identity Reconstruction Protocol
## Full design description for external assessment

> This document describes a finished, playable web game built for one real birthday party
> (29 November 2026). You cannot run it; everything a player sees and does is described below.
> Part 0 explains the overall experience. Parts 1–9 describe the nine mini-games ("missions") in detail,
> including exact rules, texts, hints and winning walkthroughs. Part 10 says what feedback is wanted.

---

## 0. The overall experience

### 0.1 Premise and tone
A fictional bureaucratic AI, **ARCHIVIST-9000** ("Ministry of Identity Reconstruction, Department of Birthdays,
Sub-department of Feelings, budget: 0 hryvnias"), has reconstructed the birthday person's life (called "the Subject")
and concluded he *"achieved everything ENTIRELY BY HIMSELF"*. But nine "influence records" are corrupted.
The nine friends at the party are treated as agents/suspects: each plays one personalised mission, which
recovers one encrypted memory fragment (one letter). Together they decrypt a message and open a vault.
In the finale the AI confesses there never was an AI: the birthday person built the whole game to thank them.

Tone target: ~90% absurd Eastern-European / Ukrainian internet-meme humour with fake-official seriousness,
~10% sincere emotion (concentrated in the finale and a few personal moments). Rules the organizer set:
no multiple-choice quizzes, no "type one answer" games, no jokes about medical/neurodivergent traits,
no ranking of friends, each mission 5–10 minutes, playable on a phone.

Opening narration (shown on the host TV, typewriter style), verbatim:
> BOOT SEQUENCE COMPLETE. · Good evening. I am ARCHIVIST-9000, Ministry of Identity Reconstruction, Department of
> Birthdays, Sub-department of Feelings (budget: 0 hryvnias). · I have reconstructed the complete life of the Subject
> using 4 terabytes of photos, 11,000 voice messages and one suspicious Excel file. · CONCLUSION: the Subject achieved
> everything ENTIRELY BY HIMSELF. · … · Hmm. · Small problem. Nine influence records are missing. Corrupted. Eaten,
> possibly, by a dog. · Without them, the reconstruction is 'technically complete but emotionally illegal'. · Nine
> people in this room are suspected of having influenced the Subject. · Each of you will complete one test. Each test
> recovers one encrypted memory fragment. · Combine all nine. Decrypt the message. Open the Identity Archive. ·
> Please do not argue with the AI. The AI has a stamp. 🔏

### 0.2 The nine missions
| # | Friend | Mission | One-line pitch (tagline) | Mechanic family |
|---|---|---|---|---|
| 1 | Olya | The Investment Committee | €100,000. Three startups. One of them is lying about a zero. | Visual due-diligence, spot-the-lie, term sheet |
| 2 | Dmitrii | The Mountain Leader Exam | Five hikers. Two beginners. One closed path. Deadline 16:45. | Topographic map route planning + live storm decision (German) |
| 3 | Yaroslav (trader) | Market Crash | $10,000. Real 2025 prices. No look-ahead. No excuses. | Live-replay trading terminal on real historical data |
| 4 | Borys | AI Password Guardian | NORA guards the archive. NORA has a few… design decisions. | Free-text prompt-injection chat, 3 levels |
| 5 | Yaroslav (Taiwan) | The Missing Film | Corrupted footage from Taipei. Director's notes in 繁體中文. | Read Chinese notes → map route → video timeline edit |
| 6 | Liya | The Keeper of Memories | The apartment hides four memories. The dog knows where. | Apartment hunt + «Что? Где? Когда?» quiz-show + map + photo timeline |
| 7 | Valeria | The Witcheress of the Nile | A sulky sand-dragon stole the Grand Rotana dessert buffet. Racket, oven, raven — win it back. | Arcade tennis + kitchen riddle puzzle + free-text letter |
| 8 | Myroslav | The Final Rally | Fifth set, 14:14. Fix the rotation, read the block, win by two. | Volleyball formation puzzle + decision-based tiebreak |
| 9 | Maxim | The Council of Nine | €100,000, one historic cinema, four groups who all want it. | Negotiation board game: talk → deal → vote |

### 0.3 Modes and devices
- **Host mode** (laptop on the TV): opening cinematic; nine portrait cards with status (CORRUPTED / ✔ MEMORY RECOVERED);
  a 3×3 fragment grid; a party join code + QR code; a "memory recovered" popup with the friend's pixel art when a
  mission completes; manual completion-code entry; the decryption step; the vault; the finale.
- **Player mode** (each friend's phone): join with a 4-letter party code → mission list → play their mission.
  Friends play simultaneously; others can watch and help.
- **Organizer/admin mode** (PIN): open any mission, force-complete ("GM SKIP"), un-complete, reset, simulate all,
  test the finale, read all hints, media readiness check.
- **Sync:** completions sync to the host through the host laptop's server (or optional Supabase). Fallback: every
  finished mission shows a completion code (e.g. `OLYA-7Q2K9C`) that can be typed on the host; codes are verified.
- **Shared mission shell** (every mission): intro screen (mission file, opening hook, tagline, BEGIN MISSION),
  💡 three progressive hints (vague → specific → near-solution), ↺ Restart, persistent progress (reload resumes),
  1–2 absurd "emergency broadcast" meme interruptions per mission, and a reward screen (fragment letter, grid
  position, reward clue, completion code, confetti). Some missions add a "❔ How to play" tutorial (briefing cards).

### 0.4 The final puzzle (cipher → vault)
Each mission's reward reveals one letter and its grid position. Dmitrii's reward explains the grid is read like a book.

|       | Col 1 | Col 2 | Col 3 |
|---|---|---|---|
| Row 1 | **B** (Yaroslav Taiwan) | **R** (Dmitrii) | **X** (Maxim) |
| Row 2 | **P** (Borys) | **D** (Olya) | **W** (Yaroslav trader) |
| Row 3 | **W** (Valeria) | **H** (Myroslav) | **U** (Liya) |

1. On the host, the group files each fragment into its cell (wrong cells are rejected: "ARCHIVE REJECTS…").
2. Read in order: `BRXPDWWHU`. Borys's reward clue: *"The archive letters were encrypted by shifting each letter FORWARD
   by 3 (Caesar). To decrypt, shift every letter BACK by 3."* → **YOUMATTER** → typed as "YOU MATTER".
3. Olya's reward clue: *"Take the four CORNERS of the decoded grid in reading order. Convert each letter to its number
   (A=1 … Z=26). Keep only the LAST digit of each number. That is the vault code."* Corners Y U T R → 25 21 20 18 →
   **5108** on a brass keypad.

### 0.5 Finale
Reveal lines (verbatim): *"RECONSTRUCTION UPDATED. · Previous conclusion: 'achieved everything entirely by himself'. ·
Status: ❌ REJECTED. Evidence overwhelmingly contradicts it. · New conclusion: he became who he is because of the people
in this room. · … · One more thing. ARCHIVIST-9000 has a confession. · There was never a missing archive. There was
never an AI. · He built all of this himself — the missions, the puzzles, the terrible jokes — · so that for once, the
birthday would be about you."*
Then: a group message (*"Thank you for being here tonight, and for everything before tonight. I could not have become
who I am without each of you. This whole thing was a very elaborate way to say it: you matter."*), one personal
appreciation card per friend (written by the birthday person; Myroslav's is still a placeholder), an AI-generated song
with timed lyrics, an optional group video, a pixel cake you blow out with 3 taps, and all nine pixel characters together.

### 0.6 Visual design
"A museum of one person": Botticelli's *The Birth of Venus* (public domain) as the hero image, catalogued as "The Birth
of the Subject", with a black redaction bar over the eyes and a red "Reconstruction in progress" stamp (later re-stamped
"Reconstructed · with help from 9 people"); parchment, brass, stamp-red and amber-terminal palette; fonts Fraunces
(titles), IBM Plex Sans/Mono (UI), VT323 (the AI's voice), Silkscreen (pixel captions); 47 hand-made pixel-art sprites
(at least two per friend: e.g. Valeria's dragon, Borys's two judokas, a film clapper and bubble tea for Taiwan, a
Bitcoin and a bull for the trader). Each mission additionally has its own visual identity (data room, alpine map,
trading terminal, security console, video editor, travel archive, fantasy resort, sports broadcast, board game).
Decorative easter eggs: clicking sprites makes them hop and talk; typing "dragon" sends a dragon across the screen.

### 0.7 Optional AI
If an Anthropic API key is configured, some free-text characters reply in natural language (NORA's small talk,
Maxim's stakeholders, Valeria's dragon and snack lines). The model never decides success — every mission has a pure,
deterministic validator — and everything works offline without a key. At the time of writing the key is NOT set, so
the offline behaviour described below is what players get.
