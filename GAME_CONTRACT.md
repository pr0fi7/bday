# GAME CONTRACT (frozen)

This file defines how missions plug into the hub. Do not change the shared files listed
under "Core (do not edit)" from a mission task — ask the core/integration owner.

## Core (do not edit from a mission)
- `src/lib/game-engine/types.ts` — FriendId, ValidationResult, MissionValidator, MissionCompletion, Hints
- `src/lib/game-engine/cipher.ts` — fragment/grid table (organizer-only), Caesar, vault code
- `src/lib/game-engine/proof.ts` — completion proof == manual completion code (`OLYA-XXXXXX`)
- `src/lib/game-engine/missionContext.tsx` — `useMission()`, `useMissionState()`
- `src/lib/persistence/*` — zustand store (`wmm:game`) and per-mission localStorage (`wmm:mission:<id>:<key>`)
- `src/components/game/MissionShell.tsx` — intro, hints, restart, GM skip, meme interrupts, reward screen
- `src/missions/registry.ts`
- `src/content/friends.ts` (texts; editable by organizer), `src/content/media.ts`

## A mission = one directory `src/missions/<id>/`
| file | contract |
|---|---|
| `index.tsx` | `"use client"`; `export default function Mission()`. Rendered by MissionShell inside `<MissionContext>`; loaded with `ssr:false`, so `window`/`localStorage` are safe. Fills the area under the 48px shell header. Must work at 375px wide and on desktop. |
| `validate.ts` | `export const validate: MissionValidator` — **pure**, deterministic, no React, no DOM. Takes the evidence object the UI submits and re-checks everything (recompute numbers, re-simulate). Never returns ok just because the UI says so. |
| `hints.ts` | `export const hints: Hints` — exactly 3 progressive hints (vague → specific → near-solution). The shell shows them via the 💡 button. |
| `*.ts` logic/data | Keep game rules/data separate from UI so they are unit-testable. |
| `__tests__/*.test.ts` | Vitest: winning evidence passes, several invalid evidence objects fail with a reason. |
| `SOLUTION.md` | Organizer-only exact winning actions. |
| `tests/e2e/solvers/<id>.ts` | Playwright solver (see below). |

## Mission API (`useMission()`)
```ts
submit(evidence): ValidationResult   // shell runs validate(); on ok => completion + reward screen
interrupt(index?)                    // show absurd "emergency broadcast" meme overlay (auto-dismiss 5s). Call 1–2x per mission at a funny moment.
hintLevel: 0..3                      // number of hints revealed; optional extra in-game guidance
isOrganizer: boolean
isTest: boolean                      // ?e2e=1 — skip long timers/animations that would slow automation
```
`useMissionState<T>(key, initial)` — like useState but persisted; cleared by the shell's Restart button.
Use it for all meaningful progress so a reload does not lose work.

## Completion record (produced by the hub, not by missions)
`{ missionId, proof, fragment, grid{row,col}, memoryId, mediaRewardId, completedAt, forced? }`
Missions never know their fragment letter. The reward screen reveals letter + grid position + reward clue.

## Media
Use `<MediaSlot src kind fallbackTitle fallbackText .../>` from `@/components/media/MediaSlot` for any optional media.
Paths from `@/content/media`. Missing files must render a designed fallback, never a broken image.

## Rules
- No multiple-choice quiz screens. No fake/nonfunctional buttons. No "coming soon".
- Must be completable in 5–10 minutes by someone who knows the subject.
- No external network calls at runtime except optional server-side LLM in `/api/*` routes guarded by env vars, with a full offline fallback.
- No jokes about medical or neurodivergent traits.
- Test IDs: add `data-testid` attributes to key controls so the Playwright solver is robust.

## Playwright solver contract
`tests/e2e/solvers/<id>.ts`:
```ts
import type { Page } from "@playwright/test";
export async function solve(page: Page): Promise<void>
```
Precondition: page is at `/mission/<id>?e2e=1`, "BEGIN MISSION" already clicked, fresh localStorage.
Postcondition: the reward screen (`[data-testid=mission-reward]`) is visible.

## Shell test IDs
`mission-start`, `hint-button`, `reveal-hint`, `restart-button`, `force-complete`, `mission-reward`,
`reward-fragment`, `reward-grid`, `completion-code`, `back-to-hub`, `meme-dismiss`.
