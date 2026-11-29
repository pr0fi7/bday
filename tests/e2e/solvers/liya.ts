import { expect, type Page } from "@playwright/test";
import { MEMORIES } from "../../../src/missions/liya/content";
import { BLACK_BOX, BLITZ_SIZE, ENVELOPES, blitzById, questionById } from "../../../src/missions/liya/puzzles";
import { HUNT_SPOTS } from "../../../src/missions/liya/apartment";
import { mapBounds, project, viewSize } from "../../../src/missions/liya/geo";
import { correctOrder } from "../../../src/missions/liya/timeline";

/** Type an answer into the ЧГК card and submit it. */
async function answer(page: Page, text: string) {
  await page.getByTestId("chgk-input").fill(text);
  await page.getByTestId("chgk-answer").click();
}

/** The drawn question is random: read its id from the card and look the answer up in puzzles.ts. */
async function drawnQuestion(page: Page) {
  const id = await page.getByTestId("question-modal").getAttribute("data-question");
  if (!id) throw new Error("no question id on the card");
  return id;
}

/** Spin the top, then play whichever sector the arrow chose. */
async function playSector(page: Page) {
  await page.getByTestId("spin-top").click();
  const modal = page.getByTestId("question-modal");
  await expect(modal).toBeVisible();
  const id = await modal.getAttribute("data-sector");
  if (ENVELOPES.some((e) => e.id === id)) {
    const q = questionById(await drawnQuestion(page));
    if (!q) throw new Error("unknown envelope question");
    await answer(page, q.accept.map((g) => g[0]).join(" and "));
  } else if (id === "blitz") {
    for (let i = 0; i < BLITZ_SIZE; i++) {
      await expect(page.getByTestId("blitz-progress")).toHaveAttribute("data-step", String(i));
      const b = blitzById(await drawnQuestion(page));
      if (!b) throw new Error("unknown blitz question");
      await answer(page, b.accept[0][0]);
    }
  } else if (id === BLACK_BOX.id) {
    await page.getByTestId("box-search").click();
    await page.getByTestId(`spot-${BLACK_BOX.spot}`).click();
    await page.getByTestId("box-submit").click();
  } else throw new Error(`unknown sector ${id}`);
  await expect(page.getByTestId("question-result")).toBeVisible();
  await page.getByTestId("question-done").click();
  await expect(modal).toBeHidden();
}

export async function solve(page: Page): Promise<void> {
  // 1. Flat: Benjamin leads to the envelope (bookshelf) and the hunt postcard (dog bed).
  for (const s of HUNT_SPOTS) {
    await page.getByTestId("dog").click();
    await page.getByTestId(`spot-${s.id}`).click();
  }
  await expect(page.getByTestId("search-note")).toContainText("postcard");

  // 2. Round table: three sectors, every one is played. Closing the game-over card jumps to the atlas.
  for (let i = 0; i < 3 && !(await page.getByTestId("atlas-map").isVisible()); i++) await playSector(page);
  await expect(page.getByTestId("atlas-map")).toBeVisible();

  // 3. Atlas: pin every postcard by tapping its (approximate) place.
  const b = mapBounds(MEMORIES);
  const { w, h } = viewSize(b);
  const map = page.getByTestId("atlas-map");
  for (const m of MEMORIES) {
    await page.getByTestId(`atlas-card-${m.id}`).click();
    await map.scrollIntoViewIfNeeded();
    const box = await map.boundingBox();
    if (!box) throw new Error("atlas map not visible");
    const pt = project(b, m);
    await map.click({ position: { x: (pt.x / w) * box.width, y: (pt.y / h) * box.height } });
    await expect(page.getByTestId(`pin-${m.id}`)).toHaveAttribute("data-ok", "1");
  }

  // 4. Timeline: tap the photos oldest → newest.
  await page.getByTestId("goto-timeline").click();
  for (const id of correctOrder(MEMORIES)) await page.getByTestId(`photo-${id}`).click();
  await page.getByTestId("timeline-check").click();
  await expect(page.getByTestId("timeline-solved")).toBeVisible();

  // 5. Suitcase → letter (fold + reopen once) → seal.
  await page.getByTestId("goto-suitcase").click();
  await page.getByTestId("open-suitcase").click();
  await expect(page.getByTestId("final-letter")).toBeVisible();
  await page.getByTestId("letter-close").click();
  await expect(page.getByTestId("final-letter")).toBeHidden();
  await page.getByTestId("open-suitcase").click();
  await expect(page.getByTestId("final-letter")).toContainText("Dear Liia");
  await page.getByTestId("seal-archive").click();
}
