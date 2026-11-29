import { expect, type Page } from "@playwright/test";

const ROUTE = ["E2", "a22", "market", "a32", "a33", "studio"];
const ORDER = ["exit2", "market", "temple", "studio"] as const;
/** [in, out] per shot */
const TRIMS: [number, number][] = [
  [0, 2],
  [3, 7],
  [0, 2.5],
  [0, 3],
];
const TRANSITIONS = ["dissolve", "whip", "cut"];

/** Real pointer drag from one element's centre to a point inside another element. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 15, from.y + 15, { steps: 3 });
  await page.mouse.move(to.x, to.y, { steps: 10 });
  await page.mouse.up();
}

async function centre(page: Page, testid: string) {
  // the DaVinci-style page bar is fixed to the bottom: centre the element in the viewport first
  await page.getByTestId(testid).evaluate((el) => el.scrollIntoView({ block: "center", inline: "center" }));
  const b = await page.getByTestId(testid).boundingBox();
  if (!b) throw new Error(`${testid} not visible`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2, b };
}

async function setField(page: Page, testid: string, v: number) {
  const f = page.getByTestId(testid);
  await f.click();
  await f.fill(String(v));
  await f.press("Enter");
  await expect(f).toHaveValue(v.toFixed(1));
}

export async function solve(page: Page): Promise<void> {
  page.setDefaultTimeout(15_000);
  // 1. SCOUT — draw the route on the map.
  await expect(page.getByTestId("map-svg")).toBeVisible();
  // Read the notes: pinyin toggle + one paid English gloss.
  await page.getByTestId("notes-pinyin").click();
  await expect(page.getByTestId("director-notes").locator("rt").first()).toBeVisible();
  await page.getByTestId("note-word-甩鏡").click();
  await expect(page.getByTestId("notes-dict")).toContainText("shuǎi jìng");
  await page.getByTestId("notes-ask").click();
  await expect(page.getByTestId("notes-gloss")).toContainText("whip pan");
  await expect(page.getByTestId("notes-patience")).toContainText("☕☕☕");
  for (const id of ROUTE) await page.getByTestId(`map-node-${id}`).click();
  await expect(page.getByTestId("map-status")).toContainText("ROUTE LOCKED");

  // 2. EDIT — first clip via a real drag from the bin onto V1, one via tap → slot, the rest via ＋.
  await page.getByTestId("page-edit").click();
  await expect(page.getByTestId("notes-timecode-help")).toContainText("source clip");
  // Bring bin + timeline on screen together (phones stack them vertically, desktop side by side).
  await page.getByTestId("timeline").evaluate((el) => el.scrollIntoView({ block: "end" }));
  await page.evaluate(() => window.scrollBy(0, 60)); // clear the fixed page bar
  const binBox = (await page.getByTestId("bin-clip-exit2").boundingBox())!;
  const tlBox = (await page.getByTestId("timeline").boundingBox())!;
  await drag(page, { x: binBox.x + binBox.width / 2, y: binBox.y + binBox.height / 2 }, { x: tlBox.x + 60, y: tlBox.y + tlBox.height - 30 });
  await expect(page.getByTestId("tl-clip-0")).toHaveAttribute("data-clip", "exit2");
  // tap-to-place: tap the market tile (preview + arm), then the slot after shot 1
  await page.getByTestId("bin-clip-market").click();
  await expect(page.getByTestId("armed-banner")).toBeVisible();
  await page.getByTestId("tl-slot-1").click();
  await expect(page.getByTestId("tl-clip-1")).toHaveAttribute("data-clip", "market");
  // add studio before temple on purpose, then fix the order with the inspector
  await page.getByTestId("bin-add-studio").click();
  await page.getByTestId("bin-add-temple").click();
  await page.getByTestId("tl-clip-3").click();
  await page.getByTestId("insp-left").click();
  for (let i = 0; i < ORDER.length; i++) await expect(page.getByTestId(`tl-clip-${i}`)).toHaveAttribute("data-clip", ORDER[i]);

  // 3. Trim. Shot 4 (studio): select it, real drag on its big yellow OUT handle; then exact values in the inspector.
  await page.getByTestId("tl-clip-3").click();
  const clip3 = await centre(page, "tl-clip-3");
  const pps = clip3.b.width / 6; // studio source = 6s
  const handle = await centre(page, "tl-trim-out-3");
  await drag(page, handle, { x: handle.x - 3 * pps, y: handle.y });
  const out3 = parseFloat(await page.getByTestId("insp-out").inputValue());
  expect(Math.abs(out3 - 3)).toBeLessThan(0.6);
  for (let i = 0; i < ORDER.length; i++) {
    await page.getByTestId(`tl-clip-${i}`).click();
    await expect(page.getByTestId("inspector")).toContainText(`Shot ${i + 1}`);
    await setField(page, "insp-len", TRIMS[i][1] - TRIMS[i][0]);
    if (TRIMS[i][0]) await setField(page, "insp-in", TRIMS[i][0]);
    await expect(page.getByTestId("insp-out")).toHaveValue(TRIMS[i][1].toFixed(1));
  }

  // 4. Transitions.
  for (let i = 0; i < TRANSITIONS.length; i++) {
    await page.getByTestId(`tl-transition-${i}`).click();
    await page.getByTestId(`tr-opt-${TRANSITIONS[i]}`).click();
    await expect(page.getByTestId(`tr-opt-${TRANSITIONS[i]}`).locator("input")).toBeChecked();
  }

  // 5. Preview the program.
  await page.getByTestId("viewer-program").click();
  await page.getByTestId("prog-start").click();
  await page.getByTestId("prog-play").click();
  await page.waitForTimeout(500);
  await page.getByTestId("prog-play").click();

  // 6. DELIVER → export → premiere → submit.
  await page.getByTestId("page-deliver").click();
  await page.getByTestId("export-button").click();
  await expect(page.getByTestId("premiere")).toBeVisible({ timeout: 10_000 });
  await page.getByTestId("submit-film").click();
}
