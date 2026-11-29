import { expect, type Page } from "@playwright/test";

const tid = (page: Page, id: string) => page.getByTestId(id);

/** tap-tap: pick up a token, then tap where it goes (works the same on 375px). */
async function put(page: Page, from: string, to: string) {
  await tid(page, from).click();
  await tid(page, to).click();
}

async function drag(page: Page, from: string, to: string) {
  const a = await tid(page, from).boundingBox();
  const b = await tid(page, to).boundingBox();
  if (!a || !b) throw new Error(`drag targets not found: ${from} → ${to}`);
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 20, { steps: 4 });
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
  await page.mouse.up();
}

/** One tap on a raw number sends it into its calculator slot. */
async function fillCalc(page: Page, c: "pawbnb" | "excuseflow" | "routesage", kinds = ["customers", "price", "cash", "burn"]) {
  const p = c[0];
  await tid(page, `tab-${c}`).click();
  for (const k of kinds) {
    await tid(page, `tok-${p}-${k}`).click();
    await expect(tid(page, `slot-${c}-${k}`)).not.toHaveClass(/border-dashed/);
  }
}

export async function solve(page: Page): Promise<void> {
  const mobile = (page.viewportSize()?.width ?? 1440) < 640;

  // Pawbnb: ARR row only, then OBJECTION — the €720K slide claim onto our €72,000 result.
  await fillCalc(page, "pawbnb", ["customers", "price"]);
  if (mobile) await put(page, "tok-p-claim-arr", "res-pawbnb-arr");
  else await drag(page, "tok-p-claim-arr", "res-pawbnb-arr");
  await tid(page, "busted-p-claim-arr").waitFor();

  // ExcuseFlow: mental maths — object to "18 months" straight onto the bank balance.
  await tid(page, "tab-excuseflow").click();
  await put(page, "tok-e-claim-runway", "tok-e-cash");
  await tid(page, "busted-e-claim-runway").waitFor();

  // RouteSage: honest — verify it fully before wiring money.
  await fillCalc(page, "routesage");

  // Term sheet.
  await tid(page, "tab-terms").click();
  await tid(page, "pick-routesage").click();
  for (let i = 0; i < 5; i++) await tid(page, "cheque-plus").click(); // 50k → 100k
  for (let i = 0; i < 6; i++) await tid(page, "pre-minus").click(); // 1.5M → 900k
  const pad = tid(page, "signature-pad");
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  if (!box) throw new Error("signature pad not found");
  await page.mouse.move(box.x + 20, box.y + box.height * 0.6);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(box.x + 20 + i * ((box.width - 40) / 12), box.y + box.height * (i % 2 ? 0.25 : 0.7));
  }
  await page.mouse.up();
  await tid(page, "submit-ic").click();
}
