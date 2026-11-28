import { test, expect } from "@playwright/test";
import { expectNoBrokenImages } from "./helpers";

const IDS = ["olya", "dmitrii", "yaroslav_trader", "borys", "yaroslav_taiwan", "liya", "valeria", "myroslav", "maxim"];

test("mobile: hub, join and every mission load without horizontal overflow or broken media", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/join");
  await expect(page.getByTestId("join-code")).toBeVisible();
  await page.getByTestId("join-offline").click();
  await expect(page.getByTestId("mission-card-olya")).toBeVisible();
  for (const id of IDS) {
    await page.goto(`/mission/${id}?e2e=1`);
    await page.getByTestId("mission-start").click();
    await page.waitForTimeout(1500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${id} horizontal overflow`).toBeLessThanOrEqual(2);
    await expectNoBrokenImages(page);
  }
});
