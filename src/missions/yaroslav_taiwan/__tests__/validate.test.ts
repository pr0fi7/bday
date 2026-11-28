import { describe, expect, it } from "vitest";
import { validate } from "../validate";
import { canExtend, locate, neighbors, turnAt, syncTransitions, moveItem, setIn, setOut, makeItem } from "../logic";

const ROUTE = ["E2", "a22", "market", "a32", "a33", "studio"];
const TIMELINE = [
  { clipId: "exit2", in: 0, out: 2 },
  { clipId: "market", in: 3, out: 7 },
  { clipId: "temple", in: 1, out: 3.5 },
  { clipId: "studio", in: 0, out: 3 },
];
const TRS = ["dissolve", "whip", "cut"];
const good = () => ({ route: [...ROUTE], timeline: TIMELINE.map((t) => ({ ...t })), transitions: [...TRS] });

function fails(ev: unknown, re?: RegExp) {
  const r = validate(ev);
  expect(r.ok).toBe(false);
  if (!r.ok && re) expect(r.reason).toMatch(re);
}

describe("yaroslav_taiwan validator", () => {
  it("accepts the winning edit", () => {
    expect(validate(good())).toEqual({ ok: true });
  });
  it("accepts trims within tolerance", () => {
    const e = good();
    e.timeline[0] = { clipId: "exit2", in: 1.1, out: 3.3 };
    e.timeline[1] = { clipId: "market", in: 3.2, out: 6.9 };
    expect(validate(e).ok).toBe(true);
  });
  it("rejects garbage", () => {
    fails(null);
    fails({});
    fails("film");
  });
  it("rejects wrong exit", () => fails({ ...good(), route: ["E1", "a12", "E2", "a22", "market", "a32", "a33", "studio"] }, /wrong exit/));
  it("rejects wrong first turn", () => fails({ ...good(), route: ["E2", "a12", "seven", "a13", "a23", "studio"] }, /wrong way/));
  it("rejects passing the bubble tea shop", () =>
    fails({ ...good(), route: ["E2", "a22", "tea", "a23", "studio"] }, /bubble-tea/));
  it("rejects teleporting route", () => fails({ ...good(), route: ["E2", "a22", "studio"] }, /teleport/));
  it("rejects route skipping the night market", () =>
    fails({ ...good(), route: ["E2", "a22", "E3", "a21", "a31", "a32", "a33", "studio"] }, /night market/));
  it("rejects turning right at the temple", () =>
    fails({ ...good(), route: ["E2", "a22", "market", "a32", "a31", "a21", "E3"] }, /temple/));
  it("rejects decoy clip", () => {
    const e = good();
    e.timeline[0] = { clipId: "exit1", in: 0, out: 2 };
    fails(e, /Shot 1/);
  });
  it("rejects wrong order", () => {
    const e = good();
    [e.timeline[1], e.timeline[2]] = [e.timeline[2], e.timeline[1]];
    fails(e, /Shot 2/);
  });
  it("rejects extra clip", () => {
    const e = good();
    e.timeline.push({ clipId: "tea", in: 0, out: 2 });
    e.transitions.push("cut");
    fails(e, /never asked/);
  });
  it("rejects bad trims", () => {
    const e = good();
    e.timeline[3] = { clipId: "studio", in: 0, out: 6 };
    fails(e, /Shot 4/);
    const f = good();
    f.timeline[1] = { clipId: "market", in: 0, out: 4 };
    fails(f, /in-point/);
  });
  it("rejects trims outside media", () => {
    const e = good();
    e.timeline[0] = { clipId: "exit2", in: 4, out: 6 };
    fails(e, /outside/);
  });
  it("rejects wrong transitions and star wipe", () => {
    fails({ ...good(), transitions: ["cut", "whip", "cut"] }, /Transition 1/);
    fails({ ...good(), transitions: ["dissolve", "whip", "star"] }, /Star/);
    fails({ ...good(), transitions: ["dissolve", "whip"] }, /corrupted/);
  });
});

describe("logic helpers", () => {
  it("turns are computed from the exit facing", () => {
    expect(turnAt(ROUTE, 0)).toBe("right");
    expect(turnAt(ROUTE, 3)).toBe("left");
    expect(turnAt(["E2", "a12"], 0)).toBe("left");
  });
  it("route drawing rules", () => {
    expect(canExtend([], "a22")).toBe(false);
    expect(canExtend([], "E2")).toBe(true);
    expect(canExtend(["E2"], "a22")).toBe(true);
    expect(canExtend(["E2"], "a33")).toBe(false);
    expect(neighbors("a33").sort()).toEqual(["a32", "studio"]);
  });
  it("timeline maths", () => {
    const items = [makeItem("exit2", "a"), makeItem("market", "b")];
    expect(locate(items, 6)).toMatchObject({ index: 1, local: 1 });
    expect(setIn(items[0], 9).in).toBe(4.5);
    expect(setOut(items[0], -1).out).toBe(0.5);
    expect(syncTransitions(["dissolve"], 3)).toEqual(["dissolve", "cut"]);
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
  });
});
