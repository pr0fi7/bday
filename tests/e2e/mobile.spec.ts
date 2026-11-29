import { test, expect, type Page } from "@playwright/test";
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

// ---- phone matrix: intro + first screen of every mission on the five target phone sizes ----
const PHONES = [
  { width: 360, height: 780 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
  { width: 393, height: 852 },
  { width: 430, height: 932 },
];

async function expectNoOverflow(page: Page, what: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `${what}: horizontal overflow`).toBeLessThanOrEqual(2);
}

/** element fully inside the viewport (no scrolling needed) */
async function expectInViewport(page: Page, testId: string, what: string) {
  const vp = page.viewportSize()!;
  const box = await page.getByTestId(testId).boundingBox();
  expect(box, `${what}: ${testId} rendered`).not.toBeNull();
  expect(box!.x, `${what}: ${testId} left edge`).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width, `${what}: ${testId} right edge`).toBeLessThanOrEqual(vp.width + 1);
  expect(box!.y, `${what}: ${testId} top edge`).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height, `${what}: ${testId} below the fold`).toBeLessThanOrEqual(vp.height + 1);
  return box!;
}

for (const vp of PHONES) {
  test.describe(`phone ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp, hasTouch: true, isMobile: true });

    test(`every mission intro + first screen fits ${vp.width}x${vp.height}`, async ({ page }, info) => {
      test.skip(info.project.name !== "mobile", "phone matrix runs in the mobile project");
      test.setTimeout(300_000);
      await page.goto("/mission/olya?e2e=1");
      await page.evaluate(() => localStorage.clear());
      for (const id of IDS) {
        const what = `${id} @${vp.width}`;
        await page.goto(`/mission/${id}?e2e=1`);
        await expect(page.getByTestId("mission-start")).toBeVisible({ timeout: 30_000 }); // dev server may compile
        await expectNoOverflow(page, `${what} intro`);
        await expectNoBrokenImages(page);
        // BEGIN reachable without scrolling, and a real touch target
        const begin = await expectInViewport(page, "mission-start", `${what} intro`);
        expect(begin.height, `${what}: BEGIN height`).toBeGreaterThanOrEqual(44);
        const lines = await page.getByTestId("mission-objective").evaluate((el) => {
          const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
          return Math.round(el.getBoundingClientRect().height / lh);
        });
        info.annotations.push({ type: "objective-lines", description: `${what}: ${lines}` });

        await page.getByTestId("mission-start").click();
        await expect(page.getByTestId("hint-button")).toBeVisible();
        await page.waitForTimeout(1200);
        await expectNoOverflow(page, `${what} first screen`);
        await expectNoBrokenImages(page);
        // header controls reachable and ≥ 44 px tall
        for (const t of ["back-to-hub", "hint-button", "restart-button"]) {
          const b = await expectInViewport(page, t, `${what} header`);
          expect(b.height, `${what}: ${t} height`).toBeGreaterThanOrEqual(44);
          expect(b.width, `${what}: ${t} width`).toBeGreaterThanOrEqual(44);
        }
      }
    });
  });
}
