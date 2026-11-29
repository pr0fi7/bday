import { describe, expect, it } from "vitest";
import { validate, validateWith, type LiyaEvidence } from "../validate";
import { DOG_NAME, FINAL_LETTER, MEMORIES } from "../content";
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
} from "../puzzles";
import { SECTORS, WIN_SCORE, angleToSector, availableSectors, gameOver, isClosed, resolveSector, score, sectorAt, spinDuration, spinRest } from "../chgk";
import { correctOrder, isOrderCorrect, tapOrder } from "../timeline";
import { isPinCorrect, mapBounds, nearestMemory, project, unproject, viewSize } from "../geo";
import { HUNT_SPOTS, POSTCARD_SPOTS, SPOTS, envelopeSpot, FINAL_SPOT } from "../apartment";
import { guide, hints } from "../hints";
import * as fs from "node:fs";
import * as path from "node:path";

const win = (): LiyaEvidence => ({
  chgk: {
    env1: { q: "goodbye", answer: "good-bye" },
    box: { answer: "shoes", viewers: true },
    blitz: { qs: ["b-listen", "b-moose", "b-tea"], answer: ["listen", "Moose", "T"] },
  },
  searched: ["bookshelf", "dogbed", "shoes"],
  pins: Object.fromEntries(MEMORIES.map((m) => [m.id, { lat: m.lat + 0.4, lon: m.lon - 0.5 }])),
  order: correctOrder(MEMORIES),
});

const fail = (e: unknown) => {
  const r = validate(e);
  expect(r.ok).toBe(false);
  return r.ok ? "" : r.reason;
};
/** the "obvious" answer built from the first key of every accept group */
const sample = (q: { accept: string[][] }) => q.accept.map((g) => g[0]).join(" and ");

describe("liya content", () => {
  it("has the four real memories, no demo markers, Benjamin the corgi", () => {
    expect(MEMORIES.map((m) => m.title)).toEqual(["Our Little Bicycle Expedition", "Paris by Car", "The Camino", "Three Travelers, Four Paws"]);
    expect(DOG_NAME).toBe("Benjamin");
    const all = JSON.stringify({ MEMORIES, FINAL_LETTER, QUESTIONS, BLITZ_POOL, BLACK_BOX, SPOTS, hints, guide });
    expect(all).not.toMatch(/DEMO|ORGANIZER|Biscui|Liya\b/);
    expect(FINAL_LETTER.greeting).toBe("Dear Liia,");
    expect(FINAL_LETTER.paragraphs).toHaveLength(8);
    expect(FINAL_LETTER.paragraphs.at(-1)).toBe("Thank you for everything. I love you. ❤️");
  });

  it("every referenced media file exists under public/", () => {
    for (const m of MEMORIES) {
      for (const media of [m.photo, ...m.extras]) {
        if (!media) continue;
        expect(media.src.startsWith("/media/missions/liya/")).toBe(true);
        expect(media.alt.length).toBeGreaterThan(10);
        for (const src of [media.src, media.poster].filter(Boolean) as string[]) expect(fs.existsSync(path.join(process.cwd(), "public", src)), src).toBe(true);
      }
    }
    expect(MEMORIES[0].photo).toBeNull(); // Kurakhove: illustrated postcard
  });

  it("chronology: Kurakhove → Ardennes → Camino → Paris", () => {
    expect(correctOrder(MEMORIES)).toEqual(["m1", "m4", "m3", "m2"]);
  });
});

describe("liya validate", () => {
  it("accepts the winning evidence", () => {
    expect(validate(win())).toEqual({ ok: true });
  });

  it("accepts a lost blitz (strict rules: it is played, the viewers keep the point)", () => {
    const e = win();
    e.chgk.blitz = { qs: ["b-listen", "b-moose", "b-tea"], answer: ["listen", "meese"], viewers: true };
    expect(validate(e)).toEqual({ ok: true });
    expect(score(e.chgk)).toEqual({ experts: 1, viewers: 2 });
  });

  it("rejects missing / garbage evidence", () => {
    expect(fail(null)).toMatch(/No evidence/);
    expect(fail("yes")).toMatch(/No evidence/);
    expect(fail({})).toMatch(/dog bed/);
  });

  it("rejects an unfound hunt postcard", () => {
    const e = win();
    e.searched = ["bookshelf"];
    expect(fail(e)).toMatch(/dog bed/);
  });

  it("rejects a missing, wrong or fake envelope question", () => {
    const e = win();
    delete e.chgk.env1;
    expect(fail(e)).toMatch(/envelope/i);
    const w = win();
    w.chgk.env1 = { q: "jour", answer: "journey" }; // only half of it
    expect(fail(w)).toMatch(/Конверт/);
    const u = win();
    u.chgk.env1 = { q: "nope", answer: "nope" };
    expect(fail(u)).toMatch(/envelope/i);
    const v = win();
    v.chgk.env1 = { q: "goodbye", answer: "hello", viewers: true };
    expect(fail(v)).toMatch(/Конверт/);
  });

  it("rejects an unfinished round table (black box / blitz)", () => {
    const a = win();
    a.chgk.box = { answer: "coats", viewers: true }; // a scarf is not a sock
    expect(fail(a)).toMatch(/Чёрный ящик/);
    const n = win();
    delete n.chgk.box;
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

  it("rejects missing and wrong pins (Paris ≠ Ardennes)", () => {
    const a = win();
    delete a.pins.m3;
    expect(fail(a)).toMatch(/not been pinned/);
    const b = win();
    b.pins.m2 = { lat: 50.25, lon: 5.6 }; // Paris postcard pinned on the Ardennes
    expect(fail(b)).toMatch(/Paris by Car.*wrong place/);
    const c = win();
    c.pins.m1 = { lat: Number.NaN, lon: 37 };
    expect(fail(c)).toMatch(/wrong place/);
  });

  it("rejects a wrong or malformed timeline", () => {
    const a = win();
    a.order = MEMORIES.map((m) => m.id); // content order is not chronological
    expect(fail(a)).toMatch(/chronological/);
    const b = win();
    b.order = ["m1", "m1", "m3", "m2"];
    expect(fail(b)).toMatch(/chronological/);
    const c = win();
    c.order = ["m1", "m4", "m3"];
    expect(fail(c)).toMatch(/chronological/);
  });

  it("requires exactly four memories", () => {
    expect(validateWith(MEMORIES.slice(0, 3), win()).ok).toBe(false);
  });
});

describe("liya question pools & answer checking", () => {
  it("are big enough, with unique ids", () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(20);
    expect(BLITZ_POOL.length).toBeGreaterThanOrEqual(15);
    const ids = [...QUESTIONS.map((q) => q.id), ...BLITZ_POOL.map((b) => b.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(ENVELOPES).toHaveLength(1);
  });

  it("every question accepts its own answer and nobody else's", () => {
    for (const q of [...QUESTIONS, ...BLITZ_POOL]) {
      expect(checkQuestion(q, sample(q)), `${q.id}: ${sample(q)}`).toBe(true);
      const canon = q.answer.split(/[(—]/)[0];
      expect(checkQuestion(q, canon), `${q.id}: ${canon}`).toBe(true);
      expect(checkQuestion(q, ""), q.id).toBe(false);
      for (const other of [...QUESTIONS, ...BLITZ_POOL]) {
        if (other !== q) expect(checkQuestion(other, sample(q)), `${other.id} accepts ${q.id}'s answer`).toBe(false);
      }
    }
  });

  it("accepts sensible variants, rejects near misses and shotgun lists", () => {
    const ok: Record<string, string[]> = {
      jour: ["Journey, journal", "journal & journey", "jorney and journal"],
      canis: ["Canary Islands", "the Canaries", "canary", "Канары"],
      posh: ["Posh", "P.O.S.H.", "Port out starboard home", "poshe", "it's posh"],
      blog: ["Blog", "we blog", "We BLOG!", "блог"],
      goodbye: ["Good-bye", "goodbye", "bye!"],
      nickname: ["nickname", "a nick name"],
      quarantine: ["quarantine", "Quarantaine", "карантин"],
      dogdays: ["the dog days", "Dog-days of summer", "dogdays"],
      cynic: ["cynic", "a cynical person", "циник"],
      "b-have": ["have", "could've", "'ve"],
      "b-seven": ["seven", "7"],
      "b-months": ["all of them", "every month", "12", "all twelve"],
      "b-pastperfect": ["past perfect", "Past Perfect Simple", "pluperfect"],
      "b-turkey": ["Turkey", "Türkiye"],
    };
    const bad: Record<string, string[]> = {
      jour: ["journey", "diary"],
      canis: ["Galapagos", "dogs"],
      posh: ["shade", "fancy", "starboard", "port", "fancy posh rich", "posh fancy rich elegant"],
      blog: ["log", "web", "vlog", "weblog", "vlog blog post diary"],
      travel: ["trip", "work", "journey travel trip voyage"],
      underdog: ["top dog", "loser"],
      souvenir: ["magnet gift souvenir memento"],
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
    const pool = QUESTIONS.map((q) => q.id);
    expect(drawQuestion(pool.slice(0, -1), [], rnd)).toBe(pool.at(-1));
    expect(drawQuestion(pool, [pool[0]], rnd)).toBe(pool[1]);
    let used: string[] = [];
    for (let g = 0; g < 5; g++) {
      const d = drawBlitz(used, [], Math.random);
      expect(new Set(d).size).toBe(3);
      for (const id of d) expect(used).not.toContain(id);
      used = [...used, ...d];
    }
    expect(drawIds(["a", "b", "c"], 3, ["a", "b", "c"], ["b"], Math.random)).toEqual(["a", "c"]);
    expect(drawBlitz([], [], seededRandom(3))).toEqual(drawBlitz([], [], seededRandom(3)));
  });
});

describe("liya mechanics", () => {
  it("round table: three sectors, scoring, game over and the arrow rules", () => {
    expect(SECTORS.map((s) => s.kind)).toEqual(["envelope", "box", "blitz"]);
    expect(WIN_SCORE).toBe(3);
    const w = win().chgk;
    expect(score(w)).toEqual({ experts: 2, viewers: 1 });
    expect(gameOver(w)).toBe(true);
    expect(gameOver({ ...w, blitz: undefined })).toBe(false);
    expect(availableSectors({}, [])).toEqual(["box", "blitz"]);
    expect(availableSectors({}, ["env1"])).toEqual(["env1", "box", "blitz"]);
    expect(availableSectors({ box: {} }, [])).toEqual(["blitz"]);
    // arrow on the envelope (not found yet) moves clockwise to the black box
    expect(SECTORS[resolveSector(sectorAt(10), ["box", "blitz"])!].id).toBe("box");
    expect(sectorAt(-10)).toBe(0);
    expect(resolveSector(0, [])).toBeNull();
    const t = angleToSector(725, 2);
    expect(t).toBeGreaterThanOrEqual(725);
    expect(sectorAt(t)).toBe(2);
    expect(spinDuration(1600)).toBeGreaterThan(spinDuration(800));
    expect(spinRest(0, 1200)).toBeGreaterThan(360);
    expect(spinDuration(1600)).toBeLessThan(1.8); // quick spins
  });

  it("every sector releases a different postcard; with the hunt, all four are covered", () => {
    const released = [...SECTORS.map((s) => MEMORIES[s.memoryIndex].id), ...POSTCARD_SPOTS.map((s) => s.postcard)];
    expect(new Set(released)).toEqual(new Set(MEMORIES.map((m) => m.id)));
  });

  it("a lost blitz closes its sector; an unsolved box with the viewers' point does not", () => {
    expect(isClosed("blitz", { qs: ["b-listen", "b-roam", "b-have"], answer: ["x"], viewers: true })).toBe(true);
    expect(isClosed("blitz", { qs: ["b-listen", "b-roam", "b-have"], answer: ["listen"] })).toBe(false);
    expect(isClosed("box", { viewers: true })).toBe(false);
    expect(isClosed("env1", { q: "jour", viewers: true })).toBe(false);
  });

  it("the hunt: envelope + postcard hidden in real spots, the letter in the suitcase", () => {
    expect(envelopeSpot("env1").id).toBe("bookshelf");
    expect(HUNT_SPOTS.map((s) => s.id)).toEqual(["bookshelf", "dogbed"]);
    expect(FINAL_SPOT.id).toBe("suitcase");
    expect(new Set(SPOTS.map((s) => s.id)).size).toBe(SPOTS.length);
  });

  it("map: every place is inside the frame, round-trips, and the nearest-marker rule separates Paris/Ardennes", () => {
    const b = mapBounds(MEMORIES);
    const { w, h } = viewSize(b);
    for (const m of MEMORIES) {
      const p = project(b, m);
      expect(p.x).toBeGreaterThan(10);
      expect(p.x).toBeLessThan(w - 10);
      expect(p.y).toBeGreaterThan(10);
      expect(p.y).toBeLessThan(h - 10);
      const back = unproject(b, p.x, p.y);
      expect(back.lat).toBeCloseTo(m.lat, 6);
      expect(isPinCorrect(m, back, MEMORIES)).toBe(true);
      expect(isPinCorrect(m, { lat: m.lat + 0.6, lon: m.lon + 0.8 }, MEMORIES)).toBe(true);
    }
    // generous for the lone places: ~2.5° off (≈ 250 km) still counts
    for (const id of ["m1", "m3"]) {
      const m = MEMORIES.find((x) => x.id === id)!;
      expect(isPinCorrect(m, { lat: m.lat + 1.5, lon: m.lon + 2.5 }, MEMORIES)).toBe(true);
    }
    const paris = MEMORIES.find((m) => m.id === "m2")!;
    const ardennes = MEMORIES.find((m) => m.id === "m4")!;
    expect(isPinCorrect(paris, ardennes, MEMORIES)).toBe(false);
    expect(nearestMemory(MEMORIES, { lat: 50.6, lon: 4.6 })?.id).toBe("m4"); // tapping "Belgium"
    expect(nearestMemory(MEMORIES, { lat: 49, lon: 31 })?.id).toBe("m1"); // tapping "Ukraine"
    expect(nearestMemory(MEMORIES, { lat: 60, lon: 20 })).toBeNull();
  });

  it("timeline: tap ordering", () => {
    expect(tapOrder([], "m1")).toEqual(["m1"]);
    expect(tapOrder(["m1", "m4"], "m1")).toEqual(["m4"]);
    expect(isOrderCorrect(MEMORIES, ["m1", "m4", "m3", "m2"])).toBe(true);
    expect(isOrderCorrect(MEMORIES, ["m1", "m3", "m4", "m2"])).toBe(false);
  });

  it("has exactly three hints and a 3–7 step guide", () => {
    expect(hints).toHaveLength(3);
    expect(guide.length).toBeGreaterThanOrEqual(3);
    expect(guide.length).toBeLessThanOrEqual(7);
  });
});
