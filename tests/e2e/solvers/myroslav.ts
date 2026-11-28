import { expect, type Page } from "@playwright/test";
import { SOLUTION_FORMATION } from "../../../src/missions/myroslav/solution";
import { bestDecision, replay, type Decision } from "../../../src/missions/myroslav/rally";

// Must match Board.tsx VB.
const VB = { x: -1.2, y: -1.6, w: 11.4, h: 11.5 };

async function drag(page: Page, role: string, tx: number, ty: number) {
  const board = page.getByTestId("board-formation");
  const court = board.getByTestId("court");
  await court.scrollIntoViewIfNeeded();
  const box = (await court.boundingBox())!;
  const piece = board.getByTestId(`piece-${role}`);
  const px = Number(await piece.getAttribute("data-x"));
  const py = Number(await piece.getAttribute("data-y"));
  const toScreen = (x: number, y: number) => ({ x: box.x + ((x - VB.x) / VB.w) * box.width, y: box.y + ((y - VB.y) / VB.h) * box.height });
  const a = toScreen(px, py);
  const b = toScreen(tx, ty);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(a.x + 12, a.y + 12, { steps: 3 });
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => {
      const x = Number(await piece.getAttribute("data-x"));
      const y = Number(await piece.getAttribute("data-y"));
      return Math.hypot(x - tx, y - ty) <= 0.25 ? "ok" : `${x},${y}`;
    }, { message: `drag ${role} to ${tx},${ty}` })
    .toBe("ok");
}

export async function solve(page: Page): Promise<void> {
  // Part 1: fix the whiteboard. Order matters only for the live overlap feedback.
  await expect(page.getByTestId("board-formation")).toBeVisible();
  for (const role of ["OH1", "S", "L", "OH2", "OPP", "MB1"]) {
    const p = SOLUTION_FORMATION[role as keyof typeof SOLUTION_FORMATION]!;
    await drag(page, role, p.x, p.y);
  }
  await page.getByTestId("lock-formation").click();

  // Part 2: the tiebreak. Read the replayed state from the DOM and play the reference decision.
  const root = page.getByTestId("myroslav-root");
  for (let guard = 0; guard < 60; guard++) {
    if (await page.getByTestId("full-time").isVisible()) break;
    if (await page.getByTestId("set-lost").isVisible()) {
      await page.getByTestId("reset-set").click();
      continue;
    }
    if (await page.getByTestId("next-rally").isVisible()) {
      await page.getByTestId("next-rally").click();
      continue;
    }
    const seed = Number(await root.getAttribute("data-seed"));
    const decisions = JSON.parse((await root.getAttribute("data-decisions")) ?? "[]") as Decision[];
    const d = bestDecision(replay(seed, decisions));
    if (!d) break;
    if (d.t === "pass") {
      const btn = page.locator("[data-testid=pass-button][data-quality=A]");
      await btn.waitFor({ timeout: 15_000 });
      await btn.dispatchEvent("pointerdown");
    } else if (d.t === "serve") await page.getByTestId(`serve-${d.zone}`).click();
    else if (d.t === "block") await page.getByTestId(`block-${d.call}`).click();
    else {
      await page.getByTestId(`option-${d.option}`).click();
      await page.getByTestId(`shot-${d.shot}`).click();
    }
    await expect(root).not.toHaveAttribute("data-decisions", JSON.stringify(decisions));
  }
  await page.getByTestId("submit-match").click();
}
