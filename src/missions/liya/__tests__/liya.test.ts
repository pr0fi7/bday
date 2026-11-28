import { describe, expect, it } from "vitest";
import { validate, validateWith, type LiyaEvidence } from "../validate";
import { MEMORIES } from "../content";
import {
  BLACK_BOX,
  BLITZ_POOL,
  BLITZ_SIZE,
  ENVELOPES,
  QUESTIONS,
  checkBlackBox,
  checkBlitz,
  checkQuestion,
  drawBlitz,
  drawIds,
  drawQuestion,
  matches,
  seededRandom,
  type Theme,
} from "../puzzles";
import {
  BOX_BY_SPIN,
  BOX_INDEX,
  SECTORS,
  angleToSector,
  availableSectors,
  forcedSector,
  gameOver,
  isClosed,
  resolveSector,
  score,
  sectorAt,
  spinDuration,
  spinRest,
  steerOmega,
  type Records,
} from "../chgk";
import { correctOrder, initialOrder, isOrderCorrect, photoClues } from "../timeline";
import { isPinCorrect, mapBounds, project, unproject } from "../geo";
import { SPOTS, envelopeSpot, FINAL_SPOT } from "../apartment";
import { hints } from "../hints";

const win = (): LiyaEvidence => ({
  chgk: {
    env1: { q: "goodbye", answer: "good-bye" },
    env2: { q: "souvenir", answer: "a souvenir", viewers: true },
    box: { answer: "shoes" },
    env3: { q: "mentor", answer: "Mentor" },
    env4: { q: "canis", answer: "Canary islands" },
    blitz: { qs: ["b-listen", "b-moose", "b-tea"], answer: ["listen", "Moose", "T"] },
  },
  pins: Object.fromEntries(MEMORIES.map((m) => [m.id, { lat: m.lat + 0.8, lon: m.lon - 0.9 }])),
  order: correctOrder(MEMORIES),
});

const fail = (e: unknown) => {
  const r = validate(e);
  expect(r.ok).toBe(false);
  return r.ok ? "" : r.reason;
};
/** the "obvious" answer built from the first key of every accept group */
const sample = (q: { accept: string[][] }) => q.accept.map((g) => g[0]).join(" and ");

describe("liya validate", () => {
  it("accepts the winning evidence", () => {
    expect(validate(win())).toEqual({ ok: true });
  });

  it("accepts a lost blitz (strict rules: it is played, the viewers keep the point)", () => {
    const e = win();
    e.chgk.blitz = { qs: ["b-listen", "b-moose", "b-tea"], answer: ["listen", "meese"], viewers: true };
    expect(validate(e)).toEqual({ ok: true });
    expect(score(e.chgk)).toEqual({ experts: 4, viewers: 2 });
  });

  it("demo order is Kraków → Lisbon → Edinburgh → Barcelona", () => {
    expect(correctOrder(MEMORIES)).toEqual(["m2", "m1", "m3", "m4"]);
  });

  it("rejects missing / garbage evidence", () => {
    expect(fail(null)).toMatch(/No evidence/);
    expect(fail("yes")).toMatch(/No evidence/);
    expect(fail({})).toMatch(/Nº1/);
  });

  it("rejects a missing, wrong, foreign or duplicated envelope question", () => {
    const e = win();
    delete e.chgk.env2;
    expect(fail(e)).toMatch(/Nº2/);
    const w = win();
    w.chgk.env1 = { q: "jour", answer: "journey" }; // only half of it
    expect(fail(w)).toMatch(/Nº1/);
    const t = win();
    t.chgk.env3 = { q: "canis", answer: "canary" }; // a dogs question in the family envelope
    expect(fail(t)).toMatch(/Nº3/);
    const u = win();
    u.chgk.env2 = { q: "nope", answer: "nope" };
    expect(fail(u)).toMatch(/Nº2/);
    const v = win();
    v.chgk.env1 = { q: "goodbye", answer: "hello", viewers: true };
    expect(fail(v)).toMatch(/Nº1/);
  });

  it("rejects an unfinished round table (black box / blitz)", () => {
    const a = win();
    a.chgk.box = { answer: "coats", viewers: true }; // a scarf is not a sock
    expect(fail(a)).toMatch(/Чёрный ящик/);
    const n = win();
    delete n.chgk.box; // the black box is never optional
    expect(fail(n)).toMatch(/Чёрный ящик/);
    const b = win();
    b.chgk.blitz = { qs: ["b-listen", "b-moose", "b-tea"], answer: ["listen", "geese", "T"] }; // wrong, but not marked lost
    expect(fail(b)).toMatch(/Блиц/);
    const c = win();
    c.chgk.blitz = { qs: ["b-listen", "b-listen", "b-tea"], answer: ["listen", "listen", "T"] };
    expect(fail(c)).toMatch(/Блиц/);
    const d = win();
    d.chgk.blitz = { qs: ["b-listen", "b-fake", "b-tea"], answer: ["listen", "x", "T"], viewers: true };
    expect(fail(d)).toMatch(/Блиц/);
    const f = win();
    delete f.chgk.blitz;
    expect(fail(f)).toMatch(/Блиц/);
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

describe("liya question pools", () => {
  it("are big enough, with unique ids and every theme covered", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(BLITZ_POOL.length).toBeGreaterThanOrEqual(15);
    const ids = [...QUESTIONS.map((q) => q.id), ...BLITZ_POOL.map((b) => b.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of ENVELOPES) expect(QUESTIONS.filter((q) => q.theme === e.theme).length, e.theme).toBeGreaterThanOrEqual(5);
    expect(new Set(ENVELOPES.map((e) => e.memoryIndex))).toEqual(new Set([0, 1, 2, 3]));
  });

  it("every question accepts its own answer and nobody else's (answers are unique)", () => {
    for (const q of [...QUESTIONS, ...BLITZ_POOL]) {
      expect(checkQuestion(q, sample(q)), `${q.id}: ${sample(q)}`).toBe(true);
      expect(checkQuestion(q, q.answer), `${q.id}: ${q.answer}`).toBe(true);
      expect(checkQuestion(q, ""), q.id).toBe(false);
      for (const other of [...QUESTIONS, ...BLITZ_POOL]) {
        if (other !== q) expect(checkQuestion(other, sample(q)), `${other.id} accepts ${q.id}'s answer`).toBe(false);
      }
    }
  });

  it("accepts sensible variants and rejects near misses", () => {
    const ok: Record<string, string[]> = {
      jour: ["Journey, journal", "journal & journey", "jorney and journal"],
      canis: ["Canary Islands", "the Canaries", "canary", "Канары"],
      posh: ["Posh", "P.O.S.H.", "Port out starboard home", "poshe"],
      blog: ["Blog", "we blog", "We BLOG!", "блог"],
      goodbye: ["Good-bye", "goodbye", "bye!"],
      nickname: ["nickname", "a nick name"],
      quarantine: ["quarantine", "Quarantaine", "карантин"],
      dogdays: ["the dog days", "Dog-days of summer", "dogdays"],
      cynic: ["cynic", "a cynical person", "циник"],
      "b-have": ["have", "could've", "'ve"],
      "b-seven": ["seven", "7"],
      "b-months": ["all of them", "every month", "12"],
      "b-pastperfect": ["past perfect", "Past Perfect Simple", "pluperfect"],
      "b-turkey": ["Turkey", "Türkiye"],
    };
    const bad: Record<string, string[]> = {
      jour: ["journey", "diary"],
      canis: ["Galapagos", "dogs"],
      posh: ["shade", "fancy", "starboard", "port"],
      blog: ["log", "web", "vlog", "weblog"],
      travel: ["trip", "work"],
      underdog: ["top dog", "loser"],
      "b-seven": ["even", "eleven"],
      "b-moose": ["meese", "mooses", "goose", "geese"],
      "b-towel": ["tower", "sponge"],
      "b-months": ["one", "february"],
      "b-port": ["passport", "airport"],
    };
    const all = [...QUESTIONS, ...BLITZ_POOL];
    for (const [id, list] of Object.entries(ok)) for (const a of list) expect(checkQuestion(all.find((q) => q.id === id)!, a), `${id}: ${a}`).toBe(true);
    for (const [id, list] of Object.entries(bad)) for (const a of list) expect(checkQuestion(all.find((q) => q.id === id)!, a), `${id}: ${a}`).toBe(false);
    expect(matches([["have", "'ve"]], "very")).toBe(false);
    expect(checkBlackBox(BLACK_BOX.spot)).toBe(true);
    expect(checkBlackBox("coats")).toBe(false);
    expect(SPOTS.find((s) => s.id === BLACK_BOX.spot)?.item).toMatch(/sock/);
  });

  it("blitz is all-or-nothing over three distinct drawn questions", () => {
    const qs = ["b-listen", "b-roam", "b-have"];
    expect(checkBlitz(qs, ["listen", "Roam", "have"])).toBe(true);
    expect(checkBlitz(qs, ["listen", "rome", "have"])).toBe(false);
    expect(checkBlitz(qs, ["listen", "roam"])).toBe(false);
    expect(checkBlitz(["b-listen", "b-listen", "b-have"], ["listen", "listen", "have"])).toBe(false);
    expect(BLITZ_SIZE).toBe(3);
  });

  it("draws never repeat within a game and prefer questions not used before", () => {
    const rnd = seededRandom(7);
    for (const e of ENVELOPES) {
      const theme = e.theme as Theme;
      const pool = QUESTIONS.filter((q) => q.theme === theme).map((q) => q.id);
      const used = pool.slice(0, pool.length - 1);
      expect(drawQuestion(theme, used, [], rnd)).toBe(pool[pool.length - 1]); // the only unused one
      expect(drawQuestion(theme, pool, [pool[0]], rnd)).toBe(pool[1]); // all used: recycle the oldest not in play
    }
    // five blitzes in a row on one device: 15 different questions
    let used: string[] = [];
    for (let g = 0; g < 5; g++) {
      const d = drawBlitz(used, [], Math.random);
      expect(new Set(d).size).toBe(3);
      for (const id of d) expect(used).not.toContain(id);
      used = [...used, ...d];
    }
    expect(drawIds(["a", "b", "c"], 3, ["a", "b", "c"], ["b"], Math.random)).toEqual(["a", "c"]);
    // seeded draws are reproducible (e2e)
    expect(drawBlitz([], [], seededRandom(3))).toEqual(drawBlitz([], [], seededRandom(3)));
  });
});

describe("liya mechanics", () => {
  it("round table: scoring, game over and the arrow rules", () => {
    const w = win().chgk;
    expect(score(w)).toEqual({ experts: 5, viewers: 1 });
    expect(gameOver(w)).toBe(true);
    expect(gameOver({ ...w, blitz: undefined })).toBe(false);
    // unfound envelopes are empty sectors; black box + blitz are always on the table
    expect(availableSectors({}, [])).toEqual(["box", "blitz"]);
    expect(availableSectors({}, ["env1"])).toEqual(["env1", "box", "blitz"]);
    // a sector the top has landed on is never offered again
    expect(availableSectors({ box: {} }, [])).toEqual(["blitz"]);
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

  it("a lost blitz closes its sector; an unsolved box with the viewers' point does not", () => {
    expect(isClosed("blitz", { qs: ["b-listen", "b-roam", "b-have"], answer: ["x"], viewers: true })).toBe(true);
    expect(isClosed("blitz", { qs: ["b-listen", "b-roam", "b-have"], answer: ["listen"] })).toBe(false);
    expect(isClosed("box", { viewers: true })).toBe(false);
    expect(isClosed("env1", { q: "jour", viewers: true })).toBe(false);
  });

  it("the black box is steered in by spin 3 at the latest", () => {
    const found = ENVELOPES.map((e) => e.id);
    expect(forcedSector({}, availableSectors({}, found))).toBeNull();
    const two: Records = { env1: { q: "jour", answer: "journey journal" }, blitz: { qs: ["b-listen", "b-roam", "b-have"], answer: [], viewers: true } };
    expect(forcedSector(two, availableSectors(two, found))).toBe(BOX_INDEX);
    expect(forcedSector({ ...two, box: {} }, availableSectors({ ...two, box: {} }, found))).toBeNull();
    expect(BOX_BY_SPIN).toBe(3);
  });

  it("simulated games: the black box is played exactly once, always among the first three spins", () => {
    const rnd = seededRandom(42);
    for (let game = 0; game < 400; game++) {
      const records: Records = {};
      const found: string[] = [];
      let angle = rnd() * 360;
      let boxSpin = -1;
      for (let spin = 1; spin <= SECTORS.length; spin++) {
        // the player sometimes finds envelopes between spins
        for (const e of ENVELOPES) if (!found.includes(e.id) && rnd() < 0.5) found.push(e.id);
        let available = availableSectors(records, found);
        if (available.length === 0) {
          found.push(...ENVELOPES.map((e) => e.id).filter((id) => !found.includes(id)));
          available = availableSectors(records, found);
        }
        const force = forcedSector(records, available);
        let omega = (rnd() < 0.5 ? -1 : 1) * (600 + rnd() * 1400);
        if (force !== null) omega = steerOmega(angle, omega, force, (rnd() - 0.5) * 36);
        angle = spinRest(angle, omega);
        const idx = resolveSector(sectorAt(angle), available)!;
        if (force !== null) expect(idx).toBe(force);
        const id = SECTORS[idx].id;
        expect(records[id]).toBeUndefined(); // never the same sector twice
        records[id] = {};
        if (id === "box") boxSpin = spin;
      }
      expect(boxSpin).toBeGreaterThanOrEqual(1);
      expect(boxSpin).toBeLessThanOrEqual(BOX_BY_SPIN);
    }
  });

  it("steering keeps the flick's direction and a believable speed", () => {
    const rnd = seededRandom(1);
    for (let i = 0; i < 500; i++) {
      const from = rnd() * 720 - 360;
      const omega = (rnd() < 0.5 ? -1 : 1) * (600 + rnd() * 1400);
      const target = Math.floor(rnd() * SECTORS.length);
      const w = steerOmega(from, omega, target, (rnd() - 0.5) * 36);
      expect(Math.sign(w)).toBe(Math.sign(omega));
      expect(Math.abs(w)).toBeGreaterThanOrEqual(600);
      expect(Math.abs(w)).toBeLessThanOrEqual(2400);
      expect(sectorAt(spinRest(from, w))).toBe(target);
    }
  });

  it("every envelope and the final letter are hidden in a real spot", () => {
    for (const e of ENVELOPES) expect(envelopeSpot(e.id)).toBeTruthy();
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
