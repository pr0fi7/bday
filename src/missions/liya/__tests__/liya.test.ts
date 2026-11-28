import { describe, expect, it } from "vitest";
import { validate, validateWith, type LiyaEvidence } from "../validate";
import { MEMORIES } from "../content";
import { BLACK_BOX, BLITZ, QUESTIONS, checkBlackBox, checkBlitz, checkQuestion, matches } from "../puzzles";
import { SECTORS, angleToSector, availableSectors, gameOver, resolveSector, score, sectorAt, spinDuration, spinRest } from "../chgk";
import { correctOrder, initialOrder, isOrderCorrect, photoClues } from "../timeline";
import { isPinCorrect, mapBounds, project, unproject } from "../geo";
import { SPOTS, envelopeSpot, FINAL_SPOT } from "../apartment";
import { hints } from "../hints";

const win = (): LiyaEvidence => ({
  chgk: {
    jour: { answer: "journey and journal" },
    canis: { answer: "Canary islands", viewers: true },
    box: { answer: "shoes" },
    posh: { answer: "Posh" },
    blog: { answer: "blog" },
    blitz: { answer: ["listen", "Roam", "have"] },
  },
  pins: Object.fromEntries(MEMORIES.map((m) => [m.id, { lat: m.lat + 0.8, lon: m.lon - 0.9 }])),
  order: correctOrder(MEMORIES),
});

const fail = (e: unknown) => {
  const r = validate(e);
  expect(r.ok).toBe(false);
  return r.ok ? "" : r.reason;
};

describe("liya validate", () => {
  it("accepts the winning evidence", () => {
    expect(validate(win())).toEqual({ ok: true });
  });

  it("demo order is Kraków → Lisbon → Edinburgh → Barcelona", () => {
    expect(correctOrder(MEMORIES)).toEqual(["m2", "m1", "m3", "m4"]);
  });

  it("rejects missing / garbage evidence", () => {
    expect(fail(null)).toMatch(/No evidence/);
    expect(fail("yes")).toMatch(/No evidence/);
    expect(fail({})).toMatch(/never answered/);
  });

  it("rejects a missing or wrong envelope answer", () => {
    const e = win();
    delete e.chgk.canis;
    expect(fail(e)).toMatch(/Nº2/);
    const w = win();
    w.chgk.jour = { answer: "journey" }; // only half of it
    expect(fail(w)).toMatch(/Nº1/);
    const v = win();
    v.chgk.posh = { answer: "shade", viewers: true };
    expect(fail(v)).toMatch(/Nº3/);
  });

  it("rejects an unfinished round table (black box / blitz)", () => {
    const a = win();
    a.chgk.box = { answer: "coats", viewers: true }; // a scarf is not a sock
    expect(fail(a)).toMatch(/Чёрный ящик/);
    const b = win();
    b.chgk.blitz = { answer: ["listen", "rome", "have"] };
    expect(fail(b)).toMatch(/Блиц/);
  });

  it("rejects missing and wrong pins", () => {
    const a = win();
    delete a.pins.m3;
    expect(fail(a)).toMatch(/not been pinned/);
    const b = win();
    b.pins.m1 = { lat: 41.39, lon: 2.17 }; // Lisbon postcard pinned on Barcelona
    expect(fail(b)).toMatch(/wrong place/);
    const c = win();
    c.pins.m2 = { lat: Number.NaN, lon: 19.94 };
    expect(fail(c)).toMatch(/wrong place/);
  });

  it("rejects a wrong or malformed timeline", () => {
    const a = win();
    a.order = MEMORIES.map((m) => m.id); // content order: Lisbon first, not oldest
    expect(fail(a)).toMatch(/chronological/);
    const b = win();
    b.order = ["m2", "m2", "m3", "m4"];
    expect(fail(b)).toMatch(/chronological/);
    const c = win();
    c.order = ["m2", "m1", "m3"];
    expect(fail(c)).toMatch(/chronological/);
  });

  it("requires exactly four memories", () => {
    expect(validateWith(MEMORIES.slice(0, 3), win()).ok).toBe(false);
  });
});

describe("liya mechanics", () => {
  it("every question accepts its own answer and sensible variants, rejects nonsense", () => {
    const ok: Record<string, string[]> = {
      jour: ["Journey, journal", "journal & journey", "jorney and journal"],
      canis: ["Canary Islands", "the Canaries", "canary", "Канары"],
      posh: ["Posh", "P.O.S.H.", "posh — port out, starboard home", "Port out starboard home", "poshe"],
      blog: ["Blog", "we blog", "We BLOG!", "блог"],
    };
    const bad: Record<string, string[]> = {
      jour: ["journey", "diary", ""],
      canis: ["Galapagos", "dogs"],
      posh: ["shade", "fancy", "starboard", "port"],
      blog: ["log", "web", "vlog", "weblog"],
    };
    for (const q of QUESTIONS) {
      for (const a of ok[q.id]) expect(checkQuestion(q, a), `${q.id}: ${a}`).toBe(true);
      for (const a of bad[q.id]) expect(checkQuestion(q, a), `${q.id}: ${a}`).toBe(false);
    }
    expect(QUESTIONS.map((q) => q.memoryIndex).sort()).toEqual([0, 1, 2, 3]);
    expect(checkBlitz(BLITZ.map((b) => b.answer))).toBe(true);
    expect(checkBlitz(["listen", "roam"])).toBe(false);
    expect(matches(BLITZ[2].accept, "we could've")).toBe(true);
    expect(matches(BLITZ[2].accept, "very")).toBe(false);
    expect(checkBlackBox(BLACK_BOX.spot)).toBe(true);
    expect(checkBlackBox("coats")).toBe(false);
    expect(SPOTS.find((s) => s.id === BLACK_BOX.spot)?.item).toMatch(/sock/);
  });

  it("round table: scoring, game over and the arrow rules", () => {
    const w = win().chgk;
    expect(score(w)).toEqual({ experts: 5, viewers: 1 });
    expect(gameOver(w)).toBe(true);
    expect(gameOver({ ...w, blitz: undefined })).toBe(false);
    // unfound envelopes are empty sectors; black box + blitz are always on the table
    expect(availableSectors({}, [])).toEqual(["box", "blitz"]);
    expect(availableSectors({}, ["jour"])).toEqual(["jour", "box", "blitz"]);
    // arrow on Nº1 (empty) moves clockwise to the black box
    expect(SECTORS[resolveSector(sectorAt(10), ["box", "blitz"])!].id).toBe("box");
    expect(sectorAt(-10)).toBe(0);
    expect(sectorAt(359 + 360)).toBe(0);
    expect(resolveSector(0, [])).toBeNull();
    const t = angleToSector(725, 2);
    expect(t).toBeGreaterThanOrEqual(725);
    expect(sectorAt(t)).toBe(2);
    // friction: a harder flick spins longer and further
    expect(spinDuration(1600)).toBeGreaterThan(spinDuration(800));
    expect(spinRest(0, 1600)).toBeGreaterThan(spinRest(0, 800));
    expect(spinRest(0, 1200)).toBeGreaterThan(540); // still well over a full turn
    expect(spinDuration(1600)).toBeLessThan(3); // no dead waiting at the table
  });

  it("every envelope and the final letter are hidden in a real spot", () => {
    for (const q of QUESTIONS) expect(envelopeSpot(q.id)).toBeTruthy();
    expect(FINAL_SPOT.id).toBe("suitcase");
    expect(new Set(SPOTS.map((s) => s.id)).size).toBe(SPOTS.length);
  });

  it("projection round-trips and the exact city is a correct pin", () => {
    const b = mapBounds(MEMORIES);
    for (const m of MEMORIES) {
      const p = project(b, m);
      const back = unproject(b, p.x, p.y);
      expect(back.lat).toBeCloseTo(m.lat, 6);
      expect(back.lon).toBeCloseTo(m.lon, 6);
      expect(isPinCorrect(m, back)).toBe(true);
      expect(isPinCorrect(m, { lat: m.lat + 5, lon: m.lon })).toBe(false);
    }
  });

  it("initial timeline is never already solved and every photo has clues", () => {
    expect(isOrderCorrect(MEMORIES, initialOrder(MEMORIES))).toBe(false);
    MEMORIES.forEach((m, i) => {
      const c = photoClues(m, i);
      expect(c.exif).toContain("▒");
      expect(c.stub.length).toBeGreaterThan(5);
    });
  });

  it("has exactly three hints", () => {
    expect(hints).toHaveLength(3);
  });
});
