import { expect, type Page } from "@playwright/test";

async function date(page: Page) {
  return ((await page.getByTestId("replay-date").textContent()) ?? "").trim();
}

/** Press ▶ and wait until the live tape auto-pauses (news day, goal, floor or end). */
async function playUntilPause(page: Page) {
  const before = await date(page);
  await page.getByTestId("play-toggle").click();
  await expect(page.getByTestId("replay-date")).not.toHaveText(before);
  await expect(page.getByTestId("trader-terminal")).toHaveAttribute("data-playing", "false", { timeout: 15000 });
  await expect(page.getByTestId("breaking-banner")).toBeVisible();
}

/** Market short: `margin` dollars of your own money at `lev`× leverage. */
async function short(page: Page, sym: string, margin: string, lev: number) {
  await page.getByTestId(`ticker-${sym}`).click();
  await page.getByTestId("side-short").click();
  await page.getByTestId("type-market").click();
  await page.getByTestId("order-size").fill(margin);
  await page.getByTestId(`lev-${lev}`).click();
  await page.getByTestId("place-order").click();
}

/** Smoke-test the chart drawing tools: one horizontal line + one Fibonacci retracement. */
async function draw(page: Page) {
  const layer = page.getByTestId("draw-layer");
  const box = (await layer.boundingBox())!;
  await page.getByTestId("draw-hline").click();
  await expect(layer).toHaveAttribute("data-tool", "hline");
  await layer.click({ position: { x: box.width * 0.5, y: box.height * 0.3 } });
  await page.getByTestId("draw-fib").click();
  await layer.click({ position: { x: box.width * 0.3, y: box.height * 0.15 } });
  await layer.click({ position: { x: box.width * 0.6, y: box.height * 0.6 } });
  await expect(layer).toHaveAttribute("data-tool", "cursor");
  await expect(page.locator('[data-testid="drawing"]')).toHaveCount(2);
}

export async function solve(page: Page): Promise<void> {
  const terminal = page.getByTestId("trader-terminal");
  await expect(terminal).toBeVisible({ timeout: 20000 });
  // e2e: the tape does not auto-start; it runs fast once ▶ is pressed.
  await expect(terminal).toHaveAttribute("data-playing", "false");
  // Birthday rules by default (Hard mode off): win at $11,000.
  await expect(page.getByTestId("hard-mode")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("objective")).toContainText("$11,000");
  // The tape starts on 2025-03-24 and auto-pauses on 04-02 ("Liberation Day", after the close).
  for (let i = 0; i < 5 && (await date(page)) < "2025-04-02"; i++) await playUntilPause(page);
  await expect(page.getByTestId("replay-date")).toHaveText("2025-04-02");
  await expect(page.getByTestId("breaking-banner")).toContainText("Liberation Day");
  await draw(page);
  // Short before the next open: $4,000 margin each at 2× ($8,000 positions).
  await short(page, "AAPL", "4000", 2);
  await short(page, "TSLA", "4000", 2);
  await expect(page.getByTestId("pending-order")).toHaveCount(2);
  // Resume through the crash headline (04-03) until the goal stops the tape on the 04-04 close.
  for (let i = 0; i < 5 && !(await page.getByTestId("run-won").isVisible()); i++) await playUntilPause(page);
  await expect(page.getByTestId("run-won")).toBeVisible();
  await expect(page.getByTestId("replay-date")).toHaveText("2025-04-04");
  await page.getByTestId("submit-run").click();
}
