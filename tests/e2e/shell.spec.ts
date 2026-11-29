import { test, expect, type Page } from "@playwright/test";
import { SOLVERS } from "./solvers";

type Stat = { startedAt?: number; completedAt?: number; elapsedMs?: number; hintsUsed: number; attempts: number; failures: number; guided?: boolean; restarts?: number };

async function stats(page: Page): Promise<Record<string, Stat>> {
  return page.evaluate(() => JSON.parse(localStorage.getItem("wmm:game") || "{}")?.state?.stats ?? {});
}

/** Mission module chunk loaded — fast-forwarding before that would trip webpack's chunk-load timeout. */
async function moduleLoaded(page: Page) {
  await expect(page.getByText("DECRYPTING MISSION MODULE")).toHaveCount(0, { timeout: 30_000 });
}

async function fresh(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.goto(url);
}

test("hint pacing: pulse + toast at 75 s, Guided finish at 240 s, survives reload (clock override)", async ({ page }) => {
  await page.clock.install();
  // ?pacing=1 re-enables the timed nudges that ?e2e=1 normally switches off
  await fresh(page, "/mission/olya?e2e=1&pacing=1");
  await page.getByTestId("mission-start").click();
  await expect(page.getByTestId("hint-button")).toBeVisible();
  await expect(page.getByTestId("hint-button")).toHaveAttribute("data-pulse", "0");
  await expect(page.getByTestId("guided-button")).toHaveCount(0);
  expect((await stats(page)).olya?.startedAt).toBeGreaterThan(0);
  await moduleLoaded(page);

  await page.clock.fastForward("01:20");
  await expect(page.getByTestId("hint-toast")).toContainText("Hint 1 available");
  await expect(page.getByTestId("hint-button")).toHaveAttribute("data-pulse", "1");
  await page.getByTestId("hint-toast").click();
  await expect(page.getByTestId("hint-panel")).toBeVisible();
  await page.getByTestId("hint-close").click();
  await expect(page.getByTestId("hint-button")).toHaveAttribute("data-pulse", "0");
  await expect(page.getByTestId("guided-button")).toHaveCount(0);

  await page.clock.fastForward("02:50"); // → ~4:10 since BEGIN
  await expect(page.getByTestId("guided-button")).toBeVisible();
  // reload keeps the clock (persisted startedAt) → button is still there
  await page.reload();
  await moduleLoaded(page);
  await expect(page.getByTestId("guided-button")).toBeVisible();
  await page.getByTestId("guided-button").click();
  await expect(page.getByTestId("guided-panel")).toBeVisible();
  const steps = page.getByTestId("guided-steps");
  if (await steps.count()) {
    const first = page.getByTestId("guided-step-0").locator("input");
    await first.check();
    await expect(first).toBeChecked();
  } else {
    await expect(page.getByTestId("guided-fallback")).toContainText("Hint 3");
  }
  // Guided finish never completes the mission by itself
  await page.getByTestId("guided-close").click();
  await expect(page.getByTestId("mission-reward")).toHaveCount(0);
  expect((await stats(page)).olya?.guided).toBe(true);
});

test("?e2e=1 without pacing: no toasts, pulses or guided button — but Guided finish is reachable from hints", async ({ page }) => {
  await page.clock.install();
  await fresh(page, "/mission/olya?e2e=1");
  await page.getByTestId("mission-start").click();
  await moduleLoaded(page);
  await page.clock.fastForward("05:00");
  await expect(page.getByTestId("hint-button")).toHaveAttribute("data-pulse", "0");
  await expect(page.getByTestId("hint-toast")).toHaveCount(0);
  await expect(page.getByTestId("guided-button")).toHaveCount(0);
  await page.getByTestId("hint-button").click();
  await page.getByTestId("guided-open").click();
  await expect(page.getByTestId("guided-panel")).toBeVisible();
});

test("stats: BEGIN, hints, restart and a successful submit are recorded locally", async ({ page }) => {
  await fresh(page, "/mission/olya?e2e=1");
  expect((await stats(page)).olya).toBeUndefined();
  await page.getByTestId("mission-start").click();
  const t0 = (await stats(page)).olya!.startedAt!;
  expect(t0).toBeGreaterThan(0);
  await page.getByTestId("hint-button").click();
  await page.getByTestId("reveal-hint").click();
  await page.getByTestId("hint-close").click();
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("restart-button").click();
  let s = (await stats(page)).olya!;
  expect(s).toMatchObject({ hintsUsed: 1, restarts: 1, attempts: 0, failures: 0, startedAt: t0 });
  await SOLVERS.olya(page);
  await expect(page.getByTestId("mission-reward")).toBeVisible({ timeout: 15_000 });
  s = (await stats(page)).olya!;
  expect(s.attempts).toBeGreaterThanOrEqual(1);
  expect(s.attempts - s.failures).toBe(1);
  expect(s.completedAt).toBeGreaterThanOrEqual(t0);
  expect(s.elapsedMs).toBe(s.completedAt! - t0);
  expect(s.startedAt).toBe(t0); // restart keeps the original start
});
