# Pass 3 — organizer feedback round (shared rules for all agents)

Read docs/DESIGN_PASS_2.md (balance: fun first, 5–10 min, not an exam) and GAME_CONTRACT.md first.
The organizer LIKES the content and story — this pass is "improve what's there", not redesign.

## Infra (important — the machine ran out of memory last time)
- Do NOT start your own dev server. A shared one runs at http://localhost:3200 (never stop it).
  If a page fails to compile because of someone else's WIP, wait 30–60 s and retry.
- Playwright: `E2E_NO_SERVER=1 E2E_PORT=3200 npx playwright test tests/e2e/single.spec.ts --project=desktop -g <id> --trace=off --output=test-results-<you>` then delete that dir.
- Never run `next build`. Never edit tsconfig.json. Throwaway scripts go in the scratchpad, not the repo.
- Unit tests: `npx vitest run src/missions/<id>`; typecheck: `npx tsc --noEmit 2>&1 | grep <id>`; lint your files with `npx eslint <paths>` (no errors — `next build` fails on lint errors, e.g. unescaped `'` in JSX → `&apos;`).

## Shared building blocks
- `src/components/game/Tutorial.tsx` — `<Tutorial steps={[{icon, title, body}]}/>`: first-open briefing cards
  (auto-opens once per run, never under ?e2e=1; floating "❔ How to play" reopens). 3–5 cards, 1–2 short sentences each.
- `src/lib/llm/server.ts` — optional Claude (route handlers only), offline fallback mandatory, never in test mode.
- Pixel art library (being built by the design agent in `src/components/pixel/`): if it exists when you finish,
  you MAY import a sprite into your mission; don't create your own copy of the library.

## Report
What changed, test results, anything the organizer must know. Keep it short.
