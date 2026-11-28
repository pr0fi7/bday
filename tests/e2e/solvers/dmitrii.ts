import { expect, type Page } from "@playwright/test";

/** On phones the map sits above the notebook: scroll it back into view before tapping. */
async function showMap(page: Page) {
  await page.getByTestId("dm-map").evaluate((el) => el.scrollIntoView({ block: "center" }));
}

/** Screen position of a waypoint (centre of its main circle). */
async function wpPoint(page: Page, id: string) {
  await showMap(page);
  const b = await page.getByTestId(`dm-wp-${id}`).locator("circle").last().boundingBox();
  if (!b) throw new Error(`waypoint ${id} not visible`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Screen position of the middle of a trail (along the path). */
async function trailPoint(page: Page, seg: string) {
  await showMap(page);
  return page.getByTestId(`dm-trail-${seg}`).evaluate((g) => {
    const path = g.querySelector("path") as SVGPathElement;
    const p = path.getPointAtLength(path.getTotalLength() * 0.5);
    const m = path.getScreenCTM()!;
    return { x: p.x * m.a + p.y * m.c + m.e, y: p.x * m.b + p.y * m.d + m.f };
  });
}

async function tapWp(page: Page, id: string) {
  const p = await wpPoint(page, id);
  await page.mouse.click(p.x, p.y);
}

async function measure(page: Page, seg: string, km: string) {
  const p = await trailPoint(page, seg);
  await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId("dm-measure-log")).toContainText(`${seg.replace("-", "–")}: ${km} km`);
}

/** Tap the compass rose (map coords 4120 / 300) three times = hidden language switch. */
async function tripleTapCompass(page: Page) {
  await showMap(page);
  const p = await page.getByTestId("dm-map").locator("svg").first().evaluate((svg) => {
    const m = (svg as SVGSVGElement).getScreenCTM()!;
    return { x: 4120 * m.a + 300 * m.c + m.e, y: 4120 * m.b + 300 * m.d + m.f };
  });
  for (let i = 0; i < 3; i++) await page.mouse.click(p.x, p.y);
}

export async function solve(page: Page): Promise<void> {
  page.setDefaultTimeout(15_000);
  const root = page.getByTestId("dm-root");

  // 0. Hidden English easter egg: compass rose 3× → English, legend title 3× → back to German.
  await tripleTapCompass(page);
  await expect(root).toHaveAttribute("data-lang", "en");
  await expect(page.getByTestId("dm-briefing-accept")).toContainText("Understood");
  for (let i = 0; i < 3; i++) await page.getByTestId("dm-legend-title").click();
  await expect(root).toHaveAttribute("data-lang", "de");

  // 1. Briefing.
  await page.getByTestId("dm-briefing-accept").click();
  await expect(page.getByTestId("dm-map")).toBeVisible();

  // 2. A tempting wrong route first (short but T4) — the commission rejects it.
  for (const id of ["A", "G", "F"]) await tapWp(page, id);
  await page.getByTestId("dm-plan-submit").click();
  await expect(page.getByTestId("dm-plan-verdict")).toContainText("T4");
  await page.getByTestId("dm-route-clear").click();

  // 3. Organizer's route over the col A → B → D → F.
  for (const id of ["A", "B", "D", "F"]) await tapWp(page, id);
  await expect(page.getByTestId("dm-leg-2")).toBeVisible();

  // 4. The Kurvimeter fills in the km automatically; 📏 MESSEN still compares other trails.
  await expect(page.getByTestId("dm-leg-0-km")).toHaveAttribute("data-value", "1,2");
  await expect(page.getByTestId("dm-leg-2-km")).toHaveAttribute("data-value", "1,6");
  await page.getByTestId("dm-tool-measure").click();
  await measure(page, "H-F", "2,60");
  await page.getByTestId("dm-tool-route").click();

  // 5. Prüfungsformel times; a 20-min break at B first (too long for the col) …
  for (const [i, m] of ["48", "30", "32"].entries()) await page.getByTestId(`dm-leg-${i}-minutes`).fill(m);
  await expect(page.getByTestId("dm-arrival")).toHaveText("15:50");
  await page.getByTestId("dm-pause-B-20").click();
  await page.getByTestId("dm-plan-submit").click();
  await expect(page.getByTestId("dm-plan-verdict")).toContainText("15:38");
  // … so a short 10-min break instead.
  await page.getByTestId("dm-pause-B-10").click();
  await page.getByTestId("dm-plan-submit").click();
  await expect(page.getByTestId("dm-plan-approved")).toContainText("16:00");
  await expect(page.getByTestId("dm-din")).toBeVisible();
  await page.getByTestId("dm-depart").click();

  // 6. Radio message at B: storm earlier, hut D closed, Alm H open.
  await expect(page.getByTestId("dm-weather-alert")).toBeVisible();
  await expect(page.getByTestId("dm-weather-alert")).toContainText("15:30");
  await page.getByTestId("dm-weather-ack").click();
  await expect(page.getByTestId("dm-weather-alert")).toBeHidden();
  await expect(page.getByTestId("dm-hut-status-D")).toBeVisible();

  // 7. Push on over the col anyway → lightning, marmot complains → back to B.
  await page.getByTestId("dm-turnaround").fill("15:15");
  await page.getByTestId("dm-next-D").click();
  await page.getByTestId("dm-go").click();
  await expect(page.getByTestId("dm-outcome")).toHaveAttribute("data-ok", "0");
  await expect(page.getByTestId("dm-outcome-text")).toContainText("Joch");
  await page.getByTestId("dm-retry").click();

  // 8. Forest trail via the Alm with the wrong turnaround (15:15 = forgot the climb) → reasoning rejected.
  await tapWp(page, "H");
  await page.getByTestId("dm-go").click();
  await expect(page.getByTestId("dm-decide-verdict")).toContainText("VERLASSEN");

  // 9. Turnaround = 15:30 − 15 − 30 = 14:45 (the −5 stepper walks back from 15:15).
  for (let i = 0; i < 6; i++) await page.getByTestId("dm-turn-minus").click();
  await expect(page.getByTestId("dm-turnaround")).toHaveValue("14:45");
  await page.getByTestId("dm-go").click();
  await expect(page.getByTestId("dm-outcome")).toHaveAttribute("data-ok", "1");
  await page.getByTestId("dm-sign").click();
}
