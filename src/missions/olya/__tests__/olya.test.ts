import { describe, expect, it } from "vitest";
import { validate, type OlyaEvidence } from "../validate";
import { CLAIMS, RAW_TOKENS, TOKEN, TRUTH, COMPANIES, resultId } from "../data";
import { computeCalc, founderReply, judgeObjection, passesMandate, recordTarget, signedLen, termMath, type AllSlots } from "../rules";
import { guide } from "../hints";
import { hints } from "../hints";

const SIG = "M10,40 L60,20 L110,60 L160,20 L210,50";

const goodSlots = (): AllSlots => ({
  pawbnb: { customers: "p-customers", price: "p-price", cash: "p-cash", burn: "p-burn" },
  excuseflow: { customers: "e-customers", price: "e-price", cash: "e-cash", burn: "e-burn" },
  routesage: { customers: "r-customers", price: "r-price", cash: "r-cash", burn: "r-burn" },
});

const win = (): OlyaEvidence => ({
  slots: goodSlots(),
  objections: [
    { claim: "p-claim-arr", target: resultId("pawbnb", "arr") },
    { claim: "e-claim-runway", target: "e-cash" },
  ],
  term: { company: "routesage", cheque: 100_000, preMoney: 900_000, signature: SIG },
});

const fail = (e: unknown) => {
  const r = validate(e);
  expect(r.ok).toBe(false);
  return r.ok ? "" : r.reason;
};

describe("olya rules", () => {
  it("raw tokens carry the organizer's numbers", () => {
    for (const c of COMPANIES) {
      const calc = computeCalc(c.id, goodSlots()[c.id]);
      expect(calc.arr).toBe(TRUTH[c.id].arr);
      expect(calc.runway).toBe(TRUTH[c.id].runway);
    }
    expect(TRUTH.pawbnb.arr).toBe(72_000);
    expect(TRUTH.excuseflow.runway).toBe(2);
    expect(TRUTH.routesage.arr).toBe(288_000);
    expect(TRUTH.routesage.runway).toBe(15);
  });
  it("only RouteSage passes the mandate", () => {
    const s = goodSlots();
    expect(passesMandate(computeCalc("routesage", s.routesage)).ok).toBe(true);
    expect(passesMandate(computeCalc("pawbnb", s.pawbnb)).ok).toBe(false);
    expect(passesMandate(computeCalc("excuseflow", s.excuseflow)).ok).toBe(false);
  });
  it("deck claims never count as calculator inputs", () => {
    expect(computeCalc("pawbnb", { customers: "p-claim-customers", price: "p-price" }).arr).toBeNull();
  });
  it("judges objections", () => {
    const s = goodSlots();
    expect(judgeObjection("p-claim-arr", "p-customers", s).sustained).toBe(true);
    expect(judgeObjection("p-claim-arr", resultId("pawbnb", "arr"), s).sustained).toBe(true);
    expect(judgeObjection("p-claim-arr", resultId("pawbnb", "arr"), {}).sustained).toBe(false);
    expect(judgeObjection("e-claim-runway", "e-burn", s).sustained).toBe(true);
    expect(judgeObjection("e-claim-runway", "e-price", s).sustained).toBe(false);
    expect(judgeObjection("r-claim-arr", "r-customers", s).sustained).toBe(false);
    expect(judgeObjection("p-claim-customers", "p-customers", s).sustained).toBe(false);
    expect(judgeObjection("p-claim-arr", "e-cash", s).sustained).toBe(false);
  });
  it("term maths + signature", () => {
    expect(termMath(100_000, 900_000)).toEqual({ post: 1_000_000, ownership: 0.1 });
    expect(signedLen(SIG)).toBeGreaterThan(80);
    expect(signedLen("M1,1")).toBe(0);
    expect(signedLen(42)).toBe(0);
  });
  it("founders sign at ≥ €900k only; €900k is the single deal that also gives 10%", () => {
    expect(founderReply("routesage", 800_000).signs).toBe(false);
    expect(founderReply("routesage", 900_000).signs).toBe(true);
    expect(founderReply("routesage", 1_200_000).signs).toBe(true);
    expect(termMath(100_000, 1_000_000)!.ownership).toBeLessThan(0.1);
  });
  it("data integrity", () => {
    expect(RAW_TOKENS.length).toBe(12);
    for (const c of CLAIMS) for (const id of c.bustedBy) expect(id.startsWith("res:") || !!TOKEN[id], id).toBe(true);
    expect(CLAIMS.filter((c) => c.lie).map((c) => c.id).sort()).toEqual(["e-claim-runway", "p-claim-arr"]);
    expect(hints.length).toBe(3);
  });
});

describe("olya validate", () => {
  it("an objection made on a result chip is filed against its raw number — clearing the calculator later can't void it", () => {
    expect(recordTarget("p-claim-arr", resultId("pawbnb", "arr"))).toBe("p-customers");
    expect(recordTarget("e-claim-runway", resultId("excuseflow", "runway"))).toBe("e-cash");
    expect(recordTarget("e-claim-runway", "e-burn")).toBe("e-burn");
    const e = win();
    e.objections[0] = { claim: "p-claim-arr", target: recordTarget("p-claim-arr", resultId("pawbnb", "arr")) };
    e.slots.pawbnb = {}; // player cleared the Pawbnb calculator after the OBJECTION
    expect(validate(e)).toEqual({ ok: true });
  });
  it("has a 3–7 step guided finish", () => {
    expect(guide.length).toBeGreaterThanOrEqual(3);
    expect(guide.length).toBeLessThanOrEqual(7);
  });
  it("accepts the winning IC pack", () => {
    expect(validate(win())).toEqual({ ok: true });
  });
  it("accepts the minimal path: only RouteSage verified, objections on raw numbers", () => {
    const e = win();
    e.slots = { routesage: goodSlots().routesage };
    e.objections = [
      { claim: "p-claim-arr", target: "p-price" },
      { claim: "e-claim-runway", target: "e-burn" },
    ];
    expect(validate(e)).toEqual({ ok: true });
  });
  it("rejects garbage", () => {
    fail(null);
    fail("yes");
    fail({});
  });
  it("rejects investing without verifying the chosen company", () => {
    const e = win();
    delete e.slots.routesage!.burn;
    expect(fail(e)).toMatch(/never verified RouteSage/);
  });
  it("rejects numbers in the wrong slot", () => {
    const e = win();
    e.slots.routesage = { ...e.slots.routesage, customers: "r-price", price: "r-customers" };
    expect(fail(e)).toMatch(/wrong kind/);
  });
  it("rejects deck numbers in the calculator", () => {
    const e = win();
    e.slots.pawbnb!.customers = "p-claim-customers";
    expect(fail(e)).toMatch(/pitch-deck number/);
  });
  it("rejects another company's numbers", () => {
    const e = win();
    e.slots.pawbnb!.cash = "r-cash";
    expect(fail(e)).toMatch(/another company/);
  });
  it("rejects cash/burn swapped", () => {
    const e = win();
    e.slots.routesage = { ...e.slots.routesage, cash: "r-burn", burn: "r-cash" };
    expect(fail(e)).toMatch(/RouteSage: the cash slot/);
  });
  it("requires both lies to be objected", () => {
    const e = win();
    e.objections = e.objections.slice(0, 1);
    expect(fail(e)).toMatch(/ExcuseFlow/);
    const f = win();
    f.objections = [];
    expect(fail(f)).toMatch(/Pawbnb/);
  });
  it("rejects unsupported objections on the record", () => {
    const e = win();
    e.objections.push({ claim: "r-claim-arr", target: "r-customers" });
    expect(fail(e)).toMatch(/Unsupported objection/);
    const f = win();
    f.objections[0] = { claim: "p-claim-arr", target: "p-cash" };
    expect(fail(f)).toMatch(/Unsupported objection/);
  });
  it("rejects investing in a failing company", () => {
    const e = win();
    e.term.company = "pawbnb";
    expect(fail(e)).toMatch(/OBJECTION|fails the mandate/);
    const f = win();
    f.objections = [{ claim: "p-claim-arr", target: "p-price" }, { claim: "e-claim-runway", target: "e-burn" }];
    f.term.company = "excuseflow";
    expect(fail(f)).toMatch(/OBJECTION/);
  });
  it("rejects wrong cheque / valuation / no signature", () => {
    const a = win();
    a.term.preMoney = 1_200_000;
    expect(fail(a)).toMatch(/opening ask/);
    const a2 = win();
    a2.term.preMoney = 800_000;
    expect(fail(a2)).toMatch(/walked out/);
    const a3 = win();
    a3.term.preMoney = 1_000_000;
    expect(fail(a3)).toMatch(/Ownership 9\.1%/);
    const b = win();
    b.term.cheque = 150_000;
    expect(fail(b)).toMatch(/only has €100,000/);
    const c = win();
    c.term.cheque = 50_000;
    expect(fail(c)).toMatch(/full €100,000/);
    const d = win();
    d.term.signature = "";
    expect(fail(d)).toMatch(/Unsigned/);
    const e = win();
    e.term = { company: "", cheque: 100_000, preMoney: 900_000, signature: SIG };
    expect(fail(e)).toMatch(/general optimism/);
  });
});
