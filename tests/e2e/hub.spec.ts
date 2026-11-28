import { test, expect } from "@playwright/test";
import { placeAllFragments, runFinale, expectNoBrokenImages } from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
});

test("landing has three modes and no broken images", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("go-host")).toBeVisible();
  await expect(page.getByTestId("go-join")).toBeVisible();
  await expect(page.getByTestId("go-admin")).toBeVisible();
  await expectNoBrokenImages(page);
});

test("manual completion codes, wrong grid cells rejected, finale gating", async ({ page }) => {
  // grab real codes from the admin page
  await page.goto("/admin");
  await page.getByTestId("admin-pin").fill("2911");
  await page.getByTestId("admin-unlock").click();
  const codes = await page.locator("td.font-mono.text-xs").allTextContents();
  expect(codes).toHaveLength(9);
  await page.getByTestId("admin-lock").click();

  await page.goto("/finale");
  await expect(page.getByText("ACCESS DENIED")).toBeVisible();

  await page.goto("/host");
  await page.getByTestId("host-local").click();
  await page.getByTestId("manual-code").fill("OLYA-NOPE00");
  await page.getByTestId("manual-code-submit").click();
  await expect(page.getByText("Code rejected")).toBeVisible();
  for (const c of codes) {
    await page.getByTestId("manual-code").fill(c.toLowerCase());
    await page.getByTestId("manual-code-submit").click();
    // each accepted code pops the memory reveal on the TV; dismiss it like the organizer would
    const popup = page.getByTestId("memory-popup");
    // the popup animates in shortly after registration — wait for it, then dismiss
    if (await popup.waitFor({ state: "visible", timeout: 3000 }).then(() => true, () => false)) {
      await page.mouse.click(5, 5);
      await expect(popup).toBeHidden();
    }
  }
  await page.mouse.click(5, 5);
  await expect(page.getByText("9/9 RECORDS RESTORED")).toBeVisible();
  // wrong placement
  await page.getByTestId("tray-olya").click();
  await page.getByTestId("cell-1-1").click();
  await expect(page.getByText(/ARCHIVE REJECTS/)).toBeVisible();
  await placeAllFragments(page);
  await page.getByTestId("host-finale").click();
  // wrong decrypt + wrong vault first
  await page.getByTestId("decrypt-input").fill("BRXPDWWHU");
  await page.getByTestId("decrypt-submit").click();
  await expect(page.getByText(/DECRYPTION REJECTED/)).toBeVisible();
  await page.getByTestId("shift-minus").click();
  await page.getByTestId("shift-minus").click();
  await page.getByTestId("shift-minus").click();
  await expect(page.getByTestId("preview-0")).toHaveText("Y");
  await page.getByTestId("decrypt-input").fill("youmatter");
  await page.getByTestId("decrypt-submit").click();
  for (const d of "1234") await page.getByTestId(`key-${d}`).click();
  await page.getByTestId("key-enter").click();
  await expect(page.getByText(/WRONG/)).toBeVisible();
  for (const d of "5108") await page.getByTestId(`key-${d}`).click();
  await page.getByTestId("key-enter").click();
  await expect(page.getByTestId("finale-reveal")).toBeVisible({ timeout: 10_000 });
  await page.getByTestId("reveal-continue").click();
  await expect(page.getByTestId("finale-thanks")).toBeVisible();
  await expect(page.getByTestId("song-player")).toBeVisible();
  await expectNoBrokenImages(page);
  // persistence: reload keeps the vault open
  await page.reload();
  await expect(page.getByTestId("finale-reveal")).toBeVisible();
});

test("organizer: simulate all, GM skip, reset", async ({ page }) => {
  await page.goto("/admin");
  await page.getByTestId("admin-pin").fill("0000");
  await page.getByTestId("admin-unlock").click();
  await expect(page.getByText(/Wrong PIN/)).toBeVisible();
  await page.getByTestId("admin-pin").fill("2911");
  await page.getByTestId("admin-unlock").click();
  await page.getByTestId("admin-force-olya").click();
  await page.goto("/mission/dmitrii?e2e=1");
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("force-complete").click();
  await expect(page.getByTestId("mission-reward")).toBeVisible();
  await expect(page.getByTestId("reward-fragment")).toHaveText("R");
  await expect(page.getByTestId("reward-grid")).toContainText("Row 1, Column 2");
  await page.goto("/admin");
  await page.getByTestId("admin-complete-all").click();
  await page.getByTestId("admin-place-all").click();
  await page.goto("/finale");
  await runFinale(page);
  await page.goto("/admin");
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("admin-reset").click();
  await page.goto("/play");
  await expect(page.getByText("0/9 fragments recovered")).toBeVisible();
});

test("hints are progressive and restart clears mission state", async ({ page }) => {
  await page.goto("/mission/olya?e2e=1");
  await page.getByTestId("mission-start").click();
  await page.getByTestId("hint-button").click();
  await expect(page.getByTestId("hint-panel")).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByTestId("reveal-hint").click();
  await expect(page.getByTestId("reveal-hint")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.mouse.click(5, 300);
  await expect(page.getByTestId("hint-button")).toContainText("3/3");
  await page.evaluate(() => localStorage.setItem("wmm:mission:olya:probe", "1"));
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("restart-button").click();
  expect(await page.evaluate(() => localStorage.getItem("wmm:mission:olya:probe"))).toBeNull();
});

test("reload mid-mission resumes play instead of showing the intro again", async ({ page }) => {
  await page.goto("/mission/olya?e2e=1");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/mission/olya?e2e=1");
  await page.getByTestId("mission-start").click();
  await expect(page.getByTestId("hint-button")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("hint-button")).toBeVisible();
  await expect(page.getByTestId("mission-start")).toHaveCount(0);
});
