# Design pass 2 — "fun first" balance (shared brief for all mission agents)

## The north star
This is a **birthday party**. Each friend plays their mission on a phone or laptop while others
watch and shout advice. Target **5–8 minutes**. Priority order when feedback conflicts:

1. **Genuinely fun to play** — tactile, visual, surprising, funny. Decisions that feel clever.
2. **Not an exam.** Less reading, fewer forms, fewer numbers to type. Show, don't tell:
   charts, cards, maps, sliders, drag & drop, animations instead of paragraphs. A paragraph > 3 lines is a smell.
3. **Not trivial either.** There must be at least one real "aha" or judgement call the
   friend's expertise helps with, and wrong choices must have visible, funny consequences
   (not just a red error line).
4. Domain authenticity — keep it correct, but simplify freely when realism costs fun.
   External expert feedback is input, not a spec: adopt what makes it *more fun or more clever*,
   skip what makes it longer or more exam-like.

## Practical rules
- Count the screens/steps. If a stage takes > 3 minutes or needs > ~8 inputs, cut or merge.
- Progressive hints (3) still required; first hint gentle, third near-solution.
- Several valid solutions are better than one; reward reasoning, not a magic number.
- Keep `validate.ts` **pure & deterministic** — it re-checks the structured evidence.
- Keep the GAME_CONTRACT (test IDs, useMissionState persistence, interrupt(), solver contract).
- Mobile (375px) must be fully playable with touch; tap fallbacks for every drag.

## Optional AI (Claude) — "more general" free text
- Shared server helper: `src/lib/llm/server.ts` → `llmEnabled()`, `llmText()`, `llmJson()` (structured outputs), `clampTurns()`.
  Import it ONLY from route handlers in `src/app/api/<id>/…/route.ts`. Never import it in client code.
- Key: `ANTHROPIC_API_KEY` in `.env.local` (server only). Without it — or on any failure/timeout — the
  mission must behave fully with its deterministic offline logic. Client calls must time out (~10 s) and fall back silently.
- Good uses: in-character replies to free text (stakeholders, guests, NORA flavour), and
  classifying free text into the mission's existing fixed schema so players can write naturally.
- The LLM never decides success and never sees secrets/solutions it could leak. If the LLM
  classifies text into structured facts (e.g. "promised check-in 15:50"), those structured facts go into
  the evidence and `validate.ts` checks them against the game rules.
- In e2e (`?e2e=1` / `isTest`) never call the LLM (deterministic tests).

## Process
- Update unit tests, `SOLUTION.md`, `hints.ts`, the Playwright solver.
- Typecheck, `npx vitest run src/missions/<id>`, run your solver against your own dev server with
  `--trace=off --output=test-results-<id>` (shared output dir clashes otherwise).
- Report: what changed, estimated play time, how hard (for an expert / for a non-expert helper), test results.
