import { describe, expect, it } from "vitest";
import { makeItem, setDuration, setInKeepLength, itemLen } from "../logic";
import { validate } from "../validate";
import { PATIENCE, PATIENCE_PER_HINT } from "../data";

describe("yaroslav_taiwan inspector trimming (tap/numeric path)", () => {
  it("IN slips the shot and keeps its length; LENGTH keeps IN", () => {
    const m = makeItem("market", "m");
    const a = setDuration(setInKeepLength(m, 3), 4); // IN first
    const b = setInKeepLength(setDuration(m, 4), 3); // LENGTH first
    expect([a.in, a.out]).toEqual([3, 7]);
    expect([b.in, b.out]).toEqual([3, 7]);
  });
  it("clamps to the source clip", () => {
    const m = makeItem("exit2", "e"); // 5 s source
    expect(setDuration(m, 9).out).toBe(5);
    const late = setInKeepLength(setDuration(m, 2), 4.8);
    expect(late.in).toBe(4.5);
    expect(late.out).toBe(5);
    const s = setDuration(setInKeepLength(m, 4), 3); // slides IN back to fit 3 s
    expect([s.in, s.out, itemLen(s)]).toEqual([2, 5, 3]);
  });
  it("a whole edit built only with the inspector validates", () => {
    const ids = ["exit2", "market", "temple", "studio"] as const;
    const lens = [2, 4, 2.5, 3];
    const tl = ids.map((id, i) => {
      let it = setDuration(makeItem(id, id), lens[i]);
      if (id === "market") it = setInKeepLength(it, 3);
      return { clipId: it.clipId, in: it.in, out: it.out };
    });
    expect(validate({ route: ["E2", "a22", "market", "a32", "a33", "studio"], timeline: tl, transitions: ["dissolve", "whip", "cut"] })).toEqual({ ok: true });
  });
  it("hints refill the patience jar enough for every glossable word", () => {
    expect(PATIENCE + 2 * PATIENCE_PER_HINT).toBeGreaterThanOrEqual(10);
  });
});
