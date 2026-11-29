import type { Page } from "@playwright/test";

/** Under ?e2e=1 the swing meter is frozen in the sweet spot, so only the aim matters. */
async function playTennis(page: Page) {
  for (let i = 0; i < 60; i++) {
    const court = page.getByTestId("court");
    if (!(await court.isVisible().catch(() => false))) return;
    const at = Number(await court.getAttribute("data-at"));
    const tail = Number(await court.getAttribute("data-tail"));
    const lunge = tail === 0 ? at : tail < 0 ? 0 : 2; // a wagging tail = it leaps all the way to that side
    const aim = lunge === 0 ? 2 : 0; // two lanes away = winner; landing in the centre → a side lane gives a lob
    await page.getByTestId(`lane-${aim}`).click();
  }
}

async function setStepper(page: Page, id: string, target: number) {
  for (let i = 0; i < 40; i++) {
    const v = Number(await page.getByTestId(`${id}-value`).getAttribute("data-value"));
    if (v === target) return;
    await page.getByTestId(v < target ? `${id}-up` : `${id}-down`).click();
  }
}

export async function solve(page: Page): Promise<void> {
  await page.getByTestId("court").waitFor();
  await playTennis(page);

  await page.getByTestId("recipe-scroll").waitFor();
  for (const ing of ["pastry", "apples", "cinnamon", "sugar", "lattice"]) await page.getByTestId(`ing-${ing}`).click();
  await setStepper(page, "temp", 180);
  await setStepper(page, "time", 45);
  await page.getByTestId("pie-bake").click();

  // the warm interstitial card between the pie and the letter: one click
  await page.getByTestId("bridge-continue").click();

  await page.getByTestId("raven-input").fill(
    "I feel sad because the dessert buffet vanished right before our party. I'd like you to bring it back and join us at the pool.",
  );
  await page.getByTestId("raven-send").click();
  await page.getByTestId("claim-buffet").click();
}
