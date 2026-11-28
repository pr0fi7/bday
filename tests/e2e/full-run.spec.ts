import { test, expect } from "@playwright/test";
import { SOLVERS } from "./solvers";
import { placeAllFragments, runFinale } from "./helpers";

/**
 * THE party rehearsal: a host (TV) and a separate player device in a shared session.
 * The player completes all nine missions through their real UIs; the host receives
 * fragments via sync, files them on the grid, decrypts, opens the vault and reaches the finale.
 */
test("all nine missions -> sync -> grid -> decrypt -> vault 5108 -> finale", async ({ browser }) => {
  test.setTimeout(900_000);
  const hostCtx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  const host = await hostCtx.newPage();
  await host.goto("/host");
  await host.getByTestId("host-create").click();
  const code = (await host.getByTestId("host-code").textContent())!.trim();
  expect(code).toMatch(/^[A-Z]{4}$/);

  const playerCtx = await browser.newContext();
  const player = await playerCtx.newPage();
  await player.goto(`/join?code=${code}`);
  await player.getByTestId("join-submit").click();
  await expect(player.getByTestId("sync-badge")).toContainText(code);

  // Wrong-wrong: missing failures should be visible per mission
  for (const [id, solve] of Object.entries(SOLVERS)) {
    await test.step(`mission ${id}`, async () => {
      await player.goto(`/mission/${id}?e2e=1`);
      await player.getByTestId("mission-start").click();
      await solve(player);
      await expect(player.getByTestId("mission-reward")).toBeVisible({ timeout: 20_000 });
      await expect(player.getByTestId("completion-code")).toContainText("-");
    });
  }

  await player.goto("/play");
  await expect(player.getByTestId("go-finale")).toBeVisible();

  // host receives all nine via polling
  await expect(host.getByText("9/9 RECORDS RESTORED")).toBeVisible({ timeout: 20_000 });
  // dismiss any memory popup
  if (await host.getByTestId("memory-popup").isVisible()) await host.keyboard.press("Escape").catch(() => {});
  await host.mouse.click(5, 5);
  await placeAllFragments(host);
  await host.getByTestId("host-finale").click();
  await runFinale(host);
});
