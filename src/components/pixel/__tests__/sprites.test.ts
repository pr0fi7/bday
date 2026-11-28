import { describe, expect, it } from "vitest";
import { SPRITES } from "../sprites";
import { FRIEND_SPRITES } from "../friendSprites";
import { FRIEND_IDS } from "@/lib/game-engine/types";

describe("pixel sprites", () => {
  for (const [name, sp] of Object.entries(SPRITES)) {
    it(`${name} is well-formed`, () => {
      const w = sp.rows[0].length;
      const frames = [sp.rows, ...(sp.frames ?? [])];
      for (const f of frames) {
        expect(f.length, `${name} frame height`).toBe(sp.rows.length);
        f.forEach((row, y) => {
          expect(row.length, `${name} row ${y} width`).toBe(w);
          for (const ch of row) if (ch !== "." && ch !== " ") expect(sp.palette[ch], `${name} missing palette '${ch}'`).toBeTruthy();
        });
      }
      expect(w).toBeLessThanOrEqual(32);
      expect(sp.rows.length).toBeLessThanOrEqual(32);
    });
  }
  it("every friend has an emblem and at least two exhibits that exist", () => {
    for (const id of FRIEND_IDS) {
      const f = FRIEND_SPRITES[id];
      expect(SPRITES[f.emblem], `${id} emblem ${f.emblem}`).toBeTruthy();
      expect(f.exhibits.length).toBeGreaterThanOrEqual(2);
      for (const e of f.exhibits) expect(SPRITES[e], `${id} exhibit ${e}`).toBeTruthy();
    }
  });
});
