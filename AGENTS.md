# AGENTS.md — working agreement for parallel agents

- Read `GAME_CONTRACT.md` first.
- Each mission agent only writes inside `src/missions/<id>/`, `tests/e2e/solvers/<id>.ts`
  and (if needed) `src/app/api/<id>/` and `public/missions/<id>/`.
- Do not edit core files, package.json or other missions. If you need a dependency, use what is installed:
  react 19, next 15, tailwind v4, framer-motion, zustand, lightweight-charts v4, vitest, @playwright/test.
- Typecheck: `npx tsc --noEmit 2>&1 | grep 'src/missions/<id>'` (other agents' WIP may show errors — ignore those).
- Unit tests: `npx vitest run src/missions/<id>`.
- Dev server: use your own dist dir and port to avoid clashes:
  `NEXT_DIST_DIR=.next-<id> npx next dev -p <port>` (stop it when done; do NOT run `next build`).
- Run your Playwright solver against your dev server:
  `E2E_NO_SERVER=1 E2E_PORT=<port> npx playwright test tests/e2e/single.spec.ts --project=desktop -g <id>`
