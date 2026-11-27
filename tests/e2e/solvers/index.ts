import type { Page } from "@playwright/test";
type Solver = (page: Page) => Promise<void>;

// Each solver module is loaded lazily so a missing solver does not break other tests.
const ids = ["olya", "dmitrii", "yaroslav_trader", "borys", "yaroslav_taiwan", "liya", "valeria", "myroslav", "maxim"] as const;

export const SOLVERS: Record<string, Solver> = Object.fromEntries(
  ids.map((id) => [
    id,
    async (page: Page) => {
      const mod = (await import(`./${id}`)) as { solve: Solver };
      await mod.solve(page);
    },
  ]),
);
