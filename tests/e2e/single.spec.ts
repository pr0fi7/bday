import { test, expect } from "@playwright/test";
import { SOLVERS } from "./solvers";

for (const [id, solve] of Object.entries(SOLVERS)) {
  test(`solve ${id}`, async ({ page }) => {
    await page.goto(`/mission/${id}?e2e=1`);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`/mission/${id}?e2e=1`);
    await page.getByTestId("mission-start").click();
    await solve(page);
    await expect(page.getByTestId("mission-reward")).toBeVisible({ timeout: 15000 });
  });
}
