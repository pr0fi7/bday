import { expect, type Page } from "@playwright/test";

async function askGroup(page: Page, group: string, question: string) {
  await page.getByTestId(`talk-${group}`).click();
  await page.getByTestId("chat-input").fill(question);
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId(`private-${group}`)).toBeVisible();
}

async function drag(page: Page, from: string, to: string) {
  await page.getByTestId(to).scrollIntoViewIfNeeded();
  await page.getByTestId(from).scrollIntoViewIfNeeded();
  const a = await page.getByTestId(from).boundingBox();
  const b = await page.getByTestId(to).boundingBox();
  if (!a || !b) throw new Error(`drag targets not found: ${from} → ${to}`);
  const vp = page.viewportSize() ?? { width: 1440, height: 900 };
  const inView = (r: { y: number; height: number }) => r.y >= 0 && r.y + r.height <= vp.height;
  if (!inView(a) || !inView(b)) {
    await tapPlace(page, from, to); // small screens: tap-to-place fallback
    return;
  }
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 20, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await page.mouse.up();
}

async function tapPlace(page: Page, from: string, to: string) {
  await page.getByTestId(from).click();
  await page.getByTestId(to).click();
}

export async function solve(page: Page): Promise<void> {
  // 1. Talk: ask WHY behind each public position → hidden need → deal token.
  await askGroup(page, "residents", "Honestly, what is the real problem with the late nights?");
  await askGroup(page, "students", "Why?");
  await askGroup(page, "business", "Does the market really need to be weekly?");
  // two-step: an open probe earns a clue, the follow-up reveals
  await page.getByTestId("talk-cinema").click();
  // the suggestion chip only fills the input — the player still sends it
  await page.getByTestId("talk-chip").filter({ hasText: "What keeps you up at night?" }).click();
  await expect(page.getByTestId("chat-input")).toHaveValue("What keeps you up at night?");
  await page.getByTestId("chat-send").click();
  await expect(page.getByTestId("chat-log")).toContainText("get through the year");
  await askGroup(page, "cinema", "How do you get through the year?");
  await page.getByTestId("to-table").click();

  // 2. Table: fund options.
  await page.getByTestId("slot-access-lift").click();
  await page.getByTestId("slot-roof-full").click();
  await page.getByTestId("slot-late-weekends").click();
  await page.getByTestId("slot-students-one").click();
  await page.getByTestId("slot-market-monthly").click();

  await drag(page, "deal-quiet", "agreement-drop");
  await tapPlace(page, "deal-curators", "agreement-drop");
  await tapPlace(page, "deal-vouchers", "agreement-drop");
  await tapPlace(page, "deal-pitch", "agreement-drop");
  await expect(page.getByTestId("budget-total")).toContainText("€74k");

  // Tabling the motion the first time triggers the storm news (roof prices jump).
  await page.getByTestId("table-motion").click();
  await page.getByTestId("news-ack").click();
  await expect(page.getByTestId("accepting-count")).toContainText("4/4");
  await expect(page.getByTestId("budget-total")).toContainText("€84k");
  await expect(page.getByTestId("deal-next")).toHaveAttribute("data-ready", "yes");

  // 3. Vote: one-line defence, then the council votes.
  await page.getByTestId("table-motion").click();
  await page.getByTestId("defense-input").fill("Section 7 is the law, and everyone deserves the balcony.");
  await page.getByTestId("call-vote").click();
}
