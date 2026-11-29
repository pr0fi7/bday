# FINAL PRODUCTION PASS — integration contract (party is TODAY)

Read first: this file, docs/PASS_3.md (infra rules), GAME_CONTRACT.md, docs/GAME_ASSESSMENT.md (your missions' sections + the
"Known limitations" there are a to-do list), and the full organizer brief excerpt for your area (given in your task).

## Priorities (in order)
1. No broken flow, no missing content, no impossible challenge.
2. Correct names + genuine personal content (never invent memories/facts).
3. ~5-minute completion for a capable FIRST-TIME player with friends helping; excellent on a PHONE.
4. Host sync + finale reliability. 5. Polish. No decorative work while 1–4 have gaps.

## Canonical display names (visible text only — internal ids stay)
| id | display name | notes |
|---|---|---|
| olya | **Olha** | |
| dmitrii | **Dmytrii** | |
| yaroslav_trader | **Yaro** | the TRADER (finance, analysis). Never "Yaroslav". |
| borys | **Borys** | |
| yaroslav_taiwan | **Yaroslav** | Taiwan / Chinese / film / modeling. Never "Yaro". |
| liya | **Liia** | sister. Dog = **Benjamin**, a corgi (not Biscuit). |
| valeria | **Valeriia** | |
| myroslav | **Myro** | |
| maxim | **Maksym** | |
Source of truth: `FRIENDS[id].name` in src/content/friends.ts (owned by Agent A). Inside missions, prefer importing
`FRIENDS[id].name` over hardcoding; where a name is part of fixed prose, use the canonical spelling. Review matches in
context — no blind replace (e.g. a fictional startup dog stays; "Yaroslav" in Taiwan mission stays).

## Ownership (never edit files you don't own; ask the integrator instead)
- **A Content**: src/content/** (friends.ts, story.ts, finale.ts, media.ts), README.md, docs/ORGANIZER_GUIDE.md, docs/PARTY_CHECKLIST.md.
- **B Finance**: src/missions/olya/**, src/missions/yaroslav_trader/**, their solvers.
- **C Navigation & Film**: src/missions/dmitrii/**, src/missions/yaroslav_taiwan/**, their solvers.
- **D AI & Council**: src/missions/borys/**, src/missions/maxim/**, src/app/api/borys/**, src/app/api/maxim/**, their solvers.
- **E Memories**: src/missions/liya/**, public/media/missions/liya/**, its solver.
- **F Fantasy & Volleyball**: src/missions/valeria/**, src/missions/myroslav/**, src/app/api/valeria/**, their solvers.
- **G Host & Sync**: src/app/(page.tsx|host|join|play|admin|finale|api/session|api/info)/**, src/lib/session/**, src/components/game/(FragmentBoard|ManualCodeEntry|SessionSync).tsx, src/components/media/SongPlayer.tsx.
- **H Shell & QA**: src/components/game/(MissionShell|Tutorial).tsx, src/lib/persistence/**, src/lib/game-engine/** (do NOT change cipher.ts maths or proof formats), src/missions/registry.ts, tests/e2e/*.spec.ts + helpers.ts + solvers/index.ts, tests/unit/**, playwright.config.ts.

## Shared contracts (already in place / to implement)
- `hints.ts` of every mission now exports `guide: string[]` (currently `[]`). Mission owners: fill it with 3–7 short
  imperative steps that let a stuck player finish (they still perform the actions; nothing auto-completes).
  The registry passes it to the shell (`missionRegistry[id].guide`). H renders it as **Guided Finish**.
- **Hint timing (H)**: hints always manually available; the 💡 button gently pulses when hint 1/2/3 "unlocks" at
  ~75 s / 150 s / 210 s after the mission starts; at ~240 s a non-intrusive "Guided finish" button appears.
  Never under ?e2e=1 timers that block solvers.
- **Instrumentation (H)**: persist per mission in the zustand store (`wmm:game`), field
  `stats: Partial<Record<FriendId, { startedAt?: number; completedAt?: number; elapsedMs?: number; hintsUsed: number;
  attempts: number; failures: number; guided?: boolean }>>` — startedAt on BEGIN (first time), completedAt/elapsed on
  success, `failures` incremented on each rejected submit, `attempts` on each submit, restart counts noted.
  Local only. G shows it in /admin (read-only table).
- `useMission()` gains nothing mandatory. Missions keep calling `submit()`; failures are counted by the shell.

## Mobile-first (every mission owner, for their missions)
Viewports: 360×780, 375×812, 390×844, 393×852, 430×932 (+ one narrow landscape where relevant), touch emulation
(`hasTouch: true, isMobile: true`). For each mission: play the full winning route by TAPS at 390×844 and at 360×780,
plus one wrong action, one hint, one restart, one reload/resume. Screenshots → inspect → fix: no horizontal overflow,
nothing essential off-screen or under the keyboard, targets ≥ 44 px for important controls, every drag has tap→tap,
no hover-only, readable text (≥ 13 px), no long unskippable animation.
H adds a Playwright "mobile-solvers" project running every solver at 390×844 with touch; your solver must pass there too
(use tap-friendly paths; `page.tap`/click both fine).

## Five-minute target
Budget: ~20 s briefing, ~45 s learn UI, 2–3 min main challenge, ~45 s final decision, ~15 s success.
Cut friction, not the mechanic. Report honest estimates as "design estimate, automation-verified, NOT human-tested".

## Infra
Shared dev server: http://localhost:3200 (started by the integrator; never stop it; don't start your own).
If compile fails due to someone's WIP, wait and retry. Playwright: `E2E_NO_SERVER=1 E2E_PORT=3200 … --trace=off
--output=test-results-<agent>` (delete after). Before hub/full-run specs, reset the in-memory LOCAL session:
`curl -X POST -H 'Content-Type: application/json' -d '{"reset":true}' localhost:3200/api/session/LOCAL`.
Never `next build`, never edit tsconfig.json, no throwaway files in the repo (use the scratchpad
/tmp/claude-10000/-home-odoo-Desktop-PROJECTS-bday/16ad70c6-d0a9-4c7c-8f98-60017748fec2/scratchpad/<agent>/).
Lint your files (`npx eslint <paths>`): 0 errors.

## Report (short)
Per mission: display name, what changed, estimated first-time time, 5-min path yes/no, mobile result (viewports
tested), remaining limitations. Never claim human testing or hardware you didn't have.
