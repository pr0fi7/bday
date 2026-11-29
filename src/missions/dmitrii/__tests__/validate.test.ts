import { describe, expect, it } from "vitest";
import { explain, problemOf, validate } from "../validate";
import { SEGMENTS, STORM, WAYPOINTS } from "../data";
import { checkPlan, decide, departFromJunction, dinMinutes, fmtTime, parseNum, parseTime, routeLegs, situation, type Pauses } from "../logic";
import { DICTS, problemText } from "../i18n";
import { TRAILS, heightAt, trailLengthM } from "../terrain";

type WP = "A" | "B" | "C" | "D" | "F" | "G" | "H";
const NORTH: WP[] = ["A", "B", "D", "F"];
const FOREST: WP[] = ["A", "B", "H", "F"];
const NORTH_LEGS = [
  { km: "1,2", minutes: "48" },
  { km: "0.9", minutes: "30" },
  { km: "1.6", minutes: "32" },
];
const FOREST_LEGS = [
  { km: "1.2", minutes: "48" },
  { km: "1,0", minutes: "20" },
  { km: "2.6", minutes: "52" },
];
const WIN = { turnaround: "14:45", next: "H", pauses: {} as Pauses };

const north = (pauses: Pauses = {}, decision: object = WIN) => ({ route: [...NORTH], legs: NORTH_LEGS.map((l) => ({ ...l })), pauses, decision: { ...decision } });
const forest = (pauses: Pauses = { H: 20 }, decision: object = { ...WIN, pauses: { H: 20 } }) => ({
  route: [...FOREST],
  legs: FOREST_LEGS.map((l) => ({ ...l })),
  pauses,
  decision: { ...decision },
});

function fails(ev: unknown, re?: RegExp) {
  const r = validate(ev);
  expect(r.ok).toBe(false);
  if (!r.ok && re) expect(r.reason).toMatch(re);
}

describe("dmitrii validator — winning plans", () => {
  it("accepts the organizer's route over the col (no break) + forest re-plan", () => {
    expect(validate(north())).toEqual({ ok: true });
  });
  it("accepts the forest route with cheese break", () => {
    expect(validate(forest())).toEqual({ ok: true });
  });
  it("accepts several break combinations", () => {
    expect(validate(north({ B: 10 }, { ...WIN, pauses: { B: 10, H: 10 } })).ok).toBe(true);
    expect(validate(north({ D: 10 })).ok).toBe(true);
    expect(validate(forest({}, WIN)).ok).toBe(true);
    expect(validate(forest({ B: 20 }, { ...WIN, pauses: { B: 20, H: 20 } })).ok).toBe(true);
  });
  it("turnaround accepts ±2 min and other formats", () => {
    for (const t of ["14:43", "1447", "14.45", "14h45"]) expect(validate(north({}, { ...WIN, turnaround: t })).ok).toBe(true);
  });
});

describe("dmitrii validator — plan stage", () => {
  it("rejects garbage", () => {
    fails(null);
    fails("plan");
    fails({}, /unbekannte/);
  });
  it("rejects the closed B–C trail", () => fails({ ...north(), route: ["A", "B", "C", "D", "F"] }, /keinen Weg|GESPERRT/));
  it("rejects the technical Grauer Steig", () => fails({ ...north(), route: ["A", "G", "F"] }, /T4/));
  it("rejects routes not ending at F or not starting at A", () => {
    fails({ ...north(), route: ["A", "B", "D"] }, /Ziel/);
    fails({ ...north(), route: ["B", "D", "F"] }, /beginnt/);
  });
  it("rejects a detour visiting B twice", () => fails({ ...north(), route: ["A", "B", "H", "B", "D", "F"] }, /doppelt/));
  it("rejects wrong route card values", () => {
    const e = north();
    e.legs[0].minutes = "24"; // forgot the ascent term
    fails(e, /A→B: Gehzeit/);
    const f = north();
    f.legs[2].minutes = "72"; // descent counted as ascent
    fails(f, /D→F: Gehzeit/);
    const g = forest();
    g.legs[2].km = "1.5"; // straight line instead of trail
    fails(g, /H→F: Distanz/);
    const h = north();
    h.legs.pop();
    fails(h, /Marschtabelle/);
  });
  it("rejects a long break that keeps the group on the col into the forecast storm", () => {
    fails(north({ B: 20 }), /D .*15:38/);
    fails(north({ D: 20 }), /D .*15:38/);
  });
  it("the 16:45 deadline binds: lavish 30-min breaks on the forest route arrive 17:00", () => {
    fails(forest({ B: 30, H: 30 }, { ...WIN, pauses: { B: 30, H: 30 } }), /17:00 — nach 16:45/);
    expect(validate(forest({ B: 30, H: 10 }, { ...WIN, pauses: { B: 30, H: 10 } })).ok).toBe(true);
    fails(north({ B: 30 }), /D .*15:48/);
  });
  it("rejects illegal breaks", () => {
    fails(north({ B: 15 }), /Pausen/);
    fails(north({ A: 10 }), /Pausen/);
    fails(north({ H: 10 }), /Pausen/);
  });
});

describe("dmitrii validator — live storm decision", () => {
  it("pushing over the col after the update = lightning", () => fails(north({}, { ...WIN, next: "D" }), /Joch|Haare/));
  it("forest planners also cannot detour over the col", () => fails(forest({}, { ...WIN, next: "D" }), /Joch/));
  it("the lightning verdict explains the failure with the player's own turnaround", () => {
    expect(problemOf(north({}, { ...WIN, next: "D" }))?.p).toMatchObject({ why: "passed", turn: "14:45", dep: "14:58" });
    expect(problemOf(north({ B: 10 }, { ...WIN, next: "D", turnaround: "15:15", pauses: { B: 10 } }))?.p).toMatchObject({ why: "wrong", dep: "14:58" });
    expect(problemOf(forest({ H: 20 }, { ...WIN, next: "D", turnaround: "", pauses: {} }))?.p).toMatchObject({ why: "none", dep: "14:48" });
    expect(explain(north({}, { ...WIN, next: "D" }), "en")).toMatch(/own turnaround 14:45 had already passed/);
  });
  it("earliest departure from B = arrival + break (or the chocolate strike)", () => {
    expect(fmtTime(departFromJunction(situation(NORTH, {})!, {}))).toBe("14:58");
    expect(fmtTime(departFromJunction(situation(FOREST, { H: 10 })!, {}))).toBe("14:48");
    expect(fmtTime(departFromJunction(situation(FOREST, { B: 20 })!, { B: 20 }))).toBe("15:08");
  });
  it("going back to the car park misses dinner", () => fails(north({}, { ...WIN, next: "A" }), /Parkplatz/));
  it("the closed trail stays closed", () => fails(north({}, { ...WIN, next: "C" }), /GESPERRT/));
  it("needs the derived turnaround time", () => {
    fails(north({}, { ...WIN, turnaround: "" }), /Umkehrzeit fehlt/);
    fails(north({}, { ...WIN, turnaround: "15:15" }), /VERLASSEN/); // forgot the walking time B→D
    fails(north({}, { ...WIN, turnaround: "15:00" }), /Puffer/); // forgot the buffer
    fails(north({}, { ...WIN, turnaround: "14:48" }), /zu spät/);
    fails(north({}, { ...WIN, turnaround: "14:15" }), /zu früh/);
  });
  it("accepts sound extra safety margin (up to 15 min earlier)", () => {
    for (const t of ["14:30", "14:38", "14:40", "14:47"]) expect(validate(north({}, { ...WIN, turnaround: t })).ok).toBe(true);
    fails(north({}, { ...WIN, turnaround: "14:29" }), /zu früh/);
  });
  it("rejects invalid decision breaks", () => {
    fails(north({}, { ...WIN, pauses: { F: 10 } }), /Pausen/);
    fails(north({}, { ...WIN, next: "" }), /Entscheidung/);
  });
});

describe("dmitrii logic", () => {
  it("parses times and numbers", () => {
    expect(parseTime("14:05")).toBe(845);
    expect(parseTime("1405")).toBe(845);
    expect(parseTime("25:00")).toBeNull();
    expect(parseNum("1,2 km")).toBe(1.2);
    expect(parseNum("abc")).toBeNull();
  });
  it("organizer numbers: A-B-D-F 3.7 km +180 m = 110 min → 15:50", () => {
    const legs = routeLegs(NORTH)!;
    expect(legs.map((l) => Math.round(l.minutes))).toEqual([48, 30, 32]);
    expect(legs.reduce((a, l) => a + l.km, 0)).toBeCloseTo(3.7);
    expect(legs.reduce((a, l) => a + l.ascent, 0)).toBe(180);
    const p = checkPlan(north());
    expect(p.ok && fmtTime(p.stops[p.stops.length - 1].arrive)).toBe("15:50");
  });
  it("forest variant is longer but valid: 4.8 km, 120 min → 16:00", () => {
    const legs = routeLegs(FOREST)!;
    expect(legs.map((l) => Math.round(l.minutes))).toEqual([48, 20, 52]);
    const p = checkPlan(forest({}, WIN));
    expect(p.ok && fmtTime(p.stops[p.stops.length - 1].arrive)).toBe("16:00");
  });
  it("turnaround derives from storm ETA − buffer − walking time", () => {
    const s = situation(NORTH, {})!;
    expect(fmtTime(s.time)).toBe("14:48");
    expect(fmtTime(s.turnLatest)).toBe("14:45");
    expect(s.strike).toBe(true);
    expect(situation(FOREST, { H: 10 })!.strike).toBe(false);
  });
  it("snack strike adds 10 min at B when no break was planned", () => {
    const o = decide(NORTH, {}, WIN);
    expect(o.ok).toBe(true);
    expect(fmtTime(o.end)).toBe("16:10");
    const o2 = decide(FOREST, { H: 10 }, { ...WIN, pauses: { H: 10 } });
    expect(fmtTime(o2.end)).toBe("16:10");
  });
  it("DIN fun extra is faster than the exam formula", () => {
    expect(Math.round(dinMinutes(NORTH)!)).toBe(89);
  });
  it("every problem has DE and EN text", () => {
    for (const lang of ["de", "en"] as const)
      for (const code of Object.keys(DICTS.de.problems))
        expect(problemText(DICTS[lang], { code: code as never, p: { leg: "X", t: "15:00", p: "D", storm: "15:30", n: 2, dir: "late", hut: "closed" } }).length).toBeGreaterThan(10);
    for (const lang of ["de", "en"] as const)
      for (const dir of ["late", "early", "walk", "buffer"]) expect(problemText(DICTS[lang], { code: "turnWrong", p: { dir } })).toMatch(/.{30}/);
    expect(Object.keys(DICTS.en.notes).sort()).toEqual(Object.keys(WAYPOINTS).sort());
    for (const lang of ["de", "en"] as const) expect(Object.keys(DICTS[lang].names).sort()).toEqual(Object.keys(WAYPOINTS).sort());
  });
});

describe("dmitrii terrain — one model for contours, spot heights and trails", () => {
  it("the Kurvimeter measures each trail as its official length", () => {
    for (const s of SEGMENTS) expect(Math.abs(trailLengthM(s.id) / 1000 - s.km)).toBeLessThan(0.005);
  });
  it("terrain passes through every spot height", () => {
    for (const w of Object.values(WAYPOINTS)) expect(Math.abs(heightAt(w.x, w.y) - w.h)).toBeLessThan(5);
  });
  it("open trails never climb noticeably above / below their end points", () => {
    for (const s of SEGMENTS.filter((q) => q.status === "open")) {
      const hs = TRAILS[s.id].map(([x, y]) => heightAt(x, y));
      const hi = Math.max(WAYPOINTS[s.a].h, WAYPOINTS[s.b].h);
      const lo = Math.min(WAYPOINTS[s.a].h, WAYPOINTS[s.b].h);
      expect(Math.max(...hs)).toBeLessThan(hi + 25);
      expect(Math.min(...hs)).toBeGreaterThan(lo - 25);
    }
  });
  it("the forest trail stays below the storm line; the col trail crosses it", () => {
    for (const id of ["B-H", "H-F", "A-B"]) expect(Math.max(...TRAILS[id].map(([x, y]) => heightAt(x, y)))).toBeLessThan(STORM.altitude);
    expect(Math.max(...TRAILS["B-D"].map(([x, y]) => heightAt(x, y)))).toBeGreaterThan(STORM.altitude);
  });
});

describe("dmitrii validator — bilingual reasons", () => {
  it("returns a stable problem code and DE/EN texts; shell reason is German", () => {
    const ev = north({}, { ...WIN, next: "A" });
    expect(problemOf(ev)?.code).toBe("back");
    expect(explain(ev, "en")).toMatch(/car park/);
    expect(explain(ev, "de")).toMatch(/Parkplatz/);
    const r = validate(ev);
    expect(!r.ok && r.reason).toBe(explain(ev, "de"));
    expect(problemOf(north())).toBeNull();
    expect(explain(north(), "en")).toBeNull();
  });
});
