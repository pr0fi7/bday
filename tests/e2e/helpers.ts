import { expect, type Page } from "@playwright/test";

export const GRID: Record<string, [number, number]> = {
  yaroslav_taiwan: [1, 1], dmitrii: [1, 2], maxim: [1, 3],
  borys: [2, 1], olya: [2, 2], yaroslav_trader: [2, 3],
  valeria: [3, 1], myroslav: [3, 2], liya: [3, 3],
};

export async function placeAllFragments(host: Page) {
  for (const [id, [r, c]] of Object.entries(GRID)) {
    await host.getByTestId(`tray-${id}`).click();
    await host.getByTestId(`cell-${r}-${c}`).click();
  }
  for (const [, [r, c]] of Object.entries(GRID)) await expect(host.getByTestId(`cell-${r}-${c}`)).not.toContainText("?");
}

export async function runFinale(page: Page) {
  await page.getByTestId("decrypt-input").fill("YOU MATTER");
  await page.getByTestId("decrypt-submit").click();
  for (const d of "5108") await page.getByTestId(`key-${d}`).click();
  await page.getByTestId("key-enter").click();
  await expect(page.getByTestId("finale-reveal")).toBeVisible({ timeout: 10_000 });
  await page.getByTestId("reveal-continue").click();
  await expect(page.getByTestId("finale-thanks")).toBeVisible();
}

export async function expectNoBrokenImages(page: Page) {
  const broken = await page.evaluate(() =>
    [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
  );
  expect(broken).toEqual([]);
}
