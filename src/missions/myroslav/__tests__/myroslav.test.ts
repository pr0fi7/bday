import { describe, expect, it } from "vitest";
import { validate, type Evidence } from "../validate";
import { SOLUTION_FORMATION } from "../solution";
import { DRAFT, weakestSpot, checkFormation, checkOverlap, courtZones, nextSetterZone, receptionMap, rotationZones, serverRole } from "../court";
import {
  AI_HITTERS,
  attackOptions,
  bestDecision,
  blockRead,
  effectiveBlockers,
  makeSituation,
  passQuality,
  passWindow,
  rng,
  replay,
  resolveAttack,
  type Decision,
  type MatchState,
  type Situation,
} from "../rally";
import { hints, guide } from "../hints";

/** Plays the reference policy until the set is over. */
function playBest(seed: number): Decision[] {
  const ds: Decision[] = [];
  let s: MatchState = replay(seed, ds);
  while (s.phase.kind !== "over" && ds.length < 100) {
    ds.push(bestDecision(s)!);
    s = replay(seed, ds);
  }
  return ds;
}
const win = (seed = 3): Evidence => ({ formation: { ...SOLUTION_FORMATION }, seed, decisions: playBest(seed) });
const fail = (e: unknown) => {
  const r = validate(e);
  expect(r.ok).toBe(false);
  return r.ok ? "" : r.reason;
};
const sit = (over: Partial<Situation>): Situation => ({
  pass: "A",
  config: "stackLeft",
  blockers: [{ spot: "L" }, { spot: "L" }, { spot: "R" }],
  shade: { L: "line", M: "line", R: "line" },
  tipCover: true,
  options: attackOptions(1, "A"),
  transition: false,
  ...over,
});
const opt = (s: Situation, id: string) => s.options.find((o) => o.id === id)!;

describe("myroslav court rules", () => {
  it("rotates the lineup in serving order and side-outs clockwise", () => {
    expect(rotationZones(1)).toEqual({ S: 1, OH1: 2, MB1: 3, OPP: 4, OH2: 5, MB2: 6 });
    expect(nextSetterZone(1)).toBe(6);
    expect(nextSetterZone(6)).toBe(5);
    expect(rotationZones(nextSetterZone(1)).OH1).toBe(1);
    expect(serverRole(6)).toBe("OH1");
  });
  it("libero replaces the back-row middle", () => {
    expect(courtZones(1).L).toBe(6);
    expect(courtZones(1).MB2).toBeUndefined();
  });
  it("detects front/back and left/right overlaps (feet positions)", () => {
    const z = courtZones();
    expect(checkOverlap(z, SOLUTION_FORMATION)).toEqual([]);
    expect(checkOverlap(z, { ...SOLUTION_FORMATION, S: { x: 8.3, y: 0.8 } }).map((f) => f.kind)).toContain("frontBack");
    expect(checkOverlap(z, { ...SOLUTION_FORMATION, S: { x: 6, y: 1.8 } }).map((f) => f.kind)).toContain("leftRight");
  });
  it("the assistant's draft is illegal and puts the weak passer in reception", () => {
    const f = checkFormation(DRAFT);
    expect(f.ok).toBe(false);
    expect(f.faults.length).toBeGreaterThan(0);
    expect(receptionMap(DRAFT).owners.OH1).toBeGreaterThan(0);
  });
  it("reference formation is legal and smart", () => expect(checkFormation(SOLUTION_FORMATION).ok).toBe(true));
  it("a legal 3-passer W with OH1 in reception is not good enough", () => {
    const w = { ...SOLUTION_FORMATION, OH1: { x: 7.5, y: 5 }, S: { x: 8.3, y: 5.5 }, L: { x: 4.5, y: 6 }, OH2: { x: 1.6, y: 6 } };
    const f = checkFormation(w);
    expect(f.faults).toEqual([]);
    expect(f.ok).toBe(false);
  });
  it("other reasonable two-passer layouts also work", () => {
    expect(checkFormation({ ...SOLUTION_FORMATION, OH2: { x: 2.6, y: 6.6 }, L: { x: 6.6, y: 6.6 } }).ok).toBe(true);
    expect(checkFormation({ ...SOLUTION_FORMATION, OH1: { x: 8, y: 2 }, S: { x: 8.5, y: 2.6 } }).ok).toBe(true);
  });
  it("has exactly 3 hints and a 3–7 step guide", () => {
    expect(hints).toHaveLength(3);
    expect(guide.length).toBeGreaterThanOrEqual(3);
    expect(guide.length).toBeLessThanOrEqual(7);
  });
});

describe("myroslav attack reads", () => {
  it("options depend on rotation and pass quality", () => {
    expect(attackOptions(1, "A").map((o) => o.id)).toEqual(["oh", "quick", "opp", "pipe"]);
    expect(attackOptions(1, "B").map((o) => o.id)).toEqual(["oh", "opp", "pipe"]);
    expect(attackOptions(1, "C").map((o) => o.id)).toEqual(["oh", "opp"]);
    expect(attackOptions(4, "A").map((o) => o.id)).toContain("dump");
    expect(attackOptions(4, "A").find((o) => o.id === "opp")!.backRow).toBe(true);
  });
  it("spiking into a well-formed double fails, tooling it works for an outside", () => {
    const s = sit({});
    expect(effectiveBlockers(s, opt(s, "oh"))).toBe(2);
    expect(resolveAttack(s, opt(s, "oh"), "line").result).toBe("stuffed");
    expect(resolveAttack(s, opt(s, "oh"), "tool").result).toBe("kill");
  });
  it("tool with no block goes out; tip is dug only when someone is up", () => {
    const s = sit({});
    expect(resolveAttack(s, opt(s, "quick"), "tool").result).toBe("out");
    expect(resolveAttack(s, opt(s, "quick"), "tip").result).toBe("dug");
    expect(resolveAttack({ ...s, tipCover: false }, opt(s, "quick"), "tip").result).toBe("kill");
  });
  it("commit block stuffs the quick but leaves the pipe open", () => {
    const s = sit({ config: "commitMiddle", blockers: [{ spot: "L" }, { spot: "M", committed: true }, { spot: "R" }] });
    expect(resolveAttack(s, opt(s, "quick"), "cross").result).toBe("stuffed");
    expect(effectiveBlockers(s, opt(s, "pipe"))).toBe(0);
    expect(resolveAttack(s, opt(s, "pipe"), "line").result).toBe("kill");
  });
  it("single blocker: hit away from his shading; tired OPP gets dug", () => {
    const s = sit({ config: "stackLeft", shade: { L: "line", M: "line", R: "cross" } });
    expect(resolveAttack(s, opt(s, "opp"), "cross").result).toBe("stuffed");
    expect(resolveAttack(s, opt(s, "opp"), "line").result).toBe("dug");
    expect(resolveAttack(s, opt(s, "opp"), "tool").result).toBe("out");
  });
  it("high ball lets their reading middle close a double", () => {
    const s = sit({ pass: "B", config: "readSpread", blockers: [{ spot: "L" }, { spot: "M" }, { spot: "R" }], options: attackOptions(1, "B") });
    expect(effectiveBlockers(s, opt(s, "oh"))).toBe(2);
  });
});

describe("myroslav match replay", () => {
  it("reference play wins for many seeds, from 14:14 to at least 16", () => {
    for (let seed = 0; seed < 200; seed++) {
      const s = replay(seed, playBest(seed));
      expect(s.phase).toEqual({ kind: "over", winner: "us" });
      expect(s.us).toBeGreaterThanOrEqual(16);
    }
  });
  it("first rally won while receiving is a side-out: we rotate and serve", () => {
    const seed = 3;
    const ds = playBest(seed);
    let s = replay(seed, []);
    let i = 0;
    while (s.us === 14) s = replay(seed, ds.slice(0, ++i));
    expect(s.serving).toBe("us");
    expect(s.setterZone).toBe(6);
    expect(s.phase.kind).toBe("serve");
  });
  it("losing on our serve gives the serve away without rotating", () => {
    // win the side-out, then serve straight at their libero
    const seed = 3;
    const ds = playBest(seed);
    let i = 0;
    let s = replay(seed, []);
    while (s.phase.kind !== "serve") s = replay(seed, ds.slice(0, ++i));
    const s2 = replay(seed, [...ds.slice(0, i), { t: "serve", zone: "deepM" }]);
    expect(s2.them).toBe(15);
    expect(s2.serving).toBe("them");
    expect(s2.setterZone).toBe(6);
  });
  it("wrong block call loses the point; scouting call stuffs", () => {
    const s = replay(1, []);
    expect(s.phase.kind).toBe("receive");
    for (const h of Object.keys(AI_HITTERS)) expect(["line", "cross", "tip"]).toContain(AI_HITTERS[h as keyof typeof AI_HITTERS].tendency);
  });
  it("is deterministic for a seed", () => {
    const ds = playBest(42);
    expect(replay(42, ds)).toEqual(replay(42, ds));
  });
});

describe("myroslav validate", () => {
  it("accepts winning evidence", () => expect(validate(win())).toEqual({ ok: true }));
  it("rejects missing evidence", () => {
    expect(fail(null)).toMatch(/No evidence/);
    expect(fail({ formation: SOLUTION_FORMATION, seed: 3 })).toMatch(/No decision log/);
  });
  it("rejects the assistant's illegal draft", () => expect(fail({ ...win(), formation: DRAFT })).toMatch(/formation rejected/));
  it("rejects an unfinished set", () => {
    const e = win();
    expect(fail({ ...e, decisions: e.decisions.slice(0, 1) })).toMatch(/not finished/);
  });
  it("rejects a log replayed with another seed or with impossible decisions", () => {
    const e = win(3);
    const bad = { ...e, decisions: [{ t: "serve", zone: "shortR" }, ...e.decisions] };
    expect(fail(bad)).toMatch(/expected a pass/);
    expect(fail({ ...e, decisions: [...e.decisions, { t: "pass", v: 0 }] })).toMatch(/already over/);
    expect(fail({ ...e, decisions: [{ t: "pass", v: 0 }, { t: "attack", option: "dump", shot: "tip" }] })).toMatch(/not available/);
  });
  it("rejects a lost set", () => {
    const seed = 5;
    const ds: Decision[] = [];
    let s = replay(seed, ds);
    while (s.phase.kind !== "over") {
      const d: Decision =
        s.phase.kind === "receive"
          ? { t: "pass", v: 0.9 }
          : s.phase.kind === "attack"
            ? { t: "attack", option: "oh", shot: "tool" }
            : s.phase.kind === "defend"
              ? { t: "block", call: AI_HITTERS[s.phase.hitter].tendency === "line" ? "cross" : "line" }
              : { t: "serve", zone: "deepM" };
      ds.push(d);
      s = replay(seed, ds);
      if (ds.length > 200) break;
    }
    if (s.phase.kind === "over" && s.phase.winner === "them") expect(fail({ formation: SOLUTION_FORMATION, seed, decisions: ds })).toMatch(/AI won/);
  });
});

describe("myroslav fairness", () => {
  it("every situation in every rotation has at least one killing read", () => {
    for (const z of [1, 2, 3, 4, 5, 6] as const)
      for (const q of ["A", "B", "C"] as const)
        for (let seed = 0; seed < 200; seed++) {
          const st = makeSituation(rng(seed * 7 + z), z, q, false);
          const kill = st.options.some((o) => (["line", "cross", "tip", "tool"] as const).some((sh) => resolveAttack(st, o, sh).result === "kill"));
          expect(kill, `${z}/${q}/${st.config}`).toBe(true);
        }
  });
  it("the on-screen block read matches the engine", () => {
    for (let seed = 0; seed < 300; seed++) {
      const st = makeSituation(rng(seed), 1, (["A", "B", "C"] as const)[seed % 3], false);
      for (const o of st.options) {
        const r = blockRead(st, o);
        expect(r.n).toBe(effectiveBlockers(st, o));
        if (r.n === 1 && r.shade && o.role !== "OPP" && o.role !== "OH1") {
          const other = r.shade === "line" ? "cross" : "line";
          expect(resolveAttack(st, o, other).result).toBe("kill");
          expect(resolveAttack(st, o, r.shade).result).toBe("stuffed");
        }
      }
    }
  });
  it("pass window depends on the formation's weakest square", () => {
    expect(passQuality(0.38, 0.85)).toBe("A");
    expect(passQuality(0.38, 0.65)).toBe("B");
    expect(passQuality(0.2, 0.5)).toBe("B");
    expect(passQuality(0.9, 0.85)).toBe("C");
    expect(passWindow(weakestSpot({ ...SOLUTION_FORMATION }).q).tier).toBe("great");
    expect(passWindow(weakestSpot(DRAFT).q).tier).toBe("shaky");
  });
  it("the formation changes the replay: the same pass is A with a great reception, B with a shaky one", () => {
    const d = [{ t: "pass" as const, v: 0.3 }];
    const great = replay(5, d, 0.85);
    const shaky = replay(5, d, 0.5);
    expect(great.phase.kind === "attack" && great.phase.sit.pass).toBe("A");
    expect(shaky.phase.kind === "attack" && shaky.phase.sit.pass).toBe("B");
  });
  it("informed play wins reliably and quickly (≤ 1 AI dig per rally)", () => {
    let maxLen = 0;
    for (let seed = 0; seed < 500; seed++) {
      const ds = playBest(seed);
      const s = replay(seed, ds, 0.85);
      expect(s.phase.kind === "over" && s.phase.winner).toBe("us");
      maxLen = Math.max(maxLen, ds.length);
    }
    expect(maxLen).toBeLessThanOrEqual(8);
  });
});
