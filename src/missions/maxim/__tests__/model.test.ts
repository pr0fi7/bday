import { describe, expect, it } from "vitest";
import { validate } from "../validate";
import { DEAL_IDS, DEALS, evaluateAll, legalCheck, outcome, POLICIES, POLICY_IDS, sanitizeAgreement, type Agreement, type DealId } from "../model";
import { ask, detectTopics, objectionFor, reactTo, revealPlausible, SUGGESTED_QUESTIONS, type Reveal } from "../dialogue";

/** Keyword reveals that the deterministic dialogue re-confirms. */
const ALL_REVEALS: Reveal[] = [
  { group: "residents", question: "Honestly, what is the real problem with the late nights?", via: "words" },
  { group: "students", question: "Why do you need three cheap nights?", via: "words" },
  { group: "business", question: "Does the market really need to be weekly?", via: "words" },
  { group: "cinema", question: "How do you pay the bills in winter?", via: "words" },
];

const base = { access: "lift", roof: "full", late: "weekends", students: "one", market: "monthly" };
/** Cheap 4/4 compromise (€84k). */
const COMPROMISE: Agreement = { policies: base, deals: ["quiet", "curators", "vouchers", "pitch"] };
/** Residents left out: loud public demands, needs only the vouchers deal (exactly €100k). */
const NIGHTLIFE: Agreement = { policies: { ...base, late: "nightly", students: "three" }, deals: ["vouchers"] };
/** Students left out. */
const NO_STUDENT_NIGHTS: Agreement = { policies: { access: "lift", roof: "full", late: "weekends", market: "monthly" }, deals: ["quiet", "vouchers", "pitch"] };
/** Cinema left out: no roof at all (cheap!). */
const NO_ROOF: Agreement = { policies: { access: "lift", late: "weekends", students: "one", market: "monthly" }, deals: ["quiet", "curators", "vouchers"] };
/** Business left out. */
const NO_SHOPS: Agreement = { policies: base, deals: ["quiet", "curators", "pitch"] };

const evidenceFor = (a: Agreement, overrides: Record<string, unknown> = {}) => ({ agreement: a, newsAcknowledged: true, reveals: ALL_REVEALS, defense: "", ...overrides });

describe("winning combinations (no single correct answer)", () => {
  it.each([
    ["compromise 4/4", COMPROMISE, 4],
    ["nightlife (residents oppose)", NIGHTLIFE, 3],
    ["no student nights (students oppose)", NO_STUDENT_NIGHTS, 3],
    ["no roof (cinema opposes)", NO_ROOF, 3],
    ["no shop deal (business opposes)", NO_SHOPS, 3],
  ] as const)("%s passes", (_n, a, n) => {
    const o = outcome(a);
    expect(o.legal.problems).toEqual([]);
    expect(o.accepting.length).toBe(n);
    expect(validate(evidenceFor(a))).toEqual({ ok: true });
  });

  it("several winning packages, every 3-group coalition possible, none without a discovered deal", () => {
    const choices = POLICY_IDS.map((p) => [undefined, ...POLICIES[p].options.map((o) => o.key)]);
    const coalitions = new Set<string>();
    let wins = 0;
    let noDealWins = 0;
    const rec = (i: number, pol: Record<string, string>) => {
      if (i === POLICY_IDS.length) {
        for (let m = 0; m < 16; m++) {
          const deals = DEAL_IDS.filter((_, j) => m & (1 << j)) as DealId[];
          const o = outcome({ policies: pol, deals });
          if (o.passes) {
            wins++;
            coalitions.add(o.accepting.join(","));
            if (deals.length === 0) noDealWins++;
          }
        }
        return;
      }
      for (const c of choices[i]) {
        const n = { ...pol };
        if (c) n[POLICY_IDS[i]] = c;
        rec(i + 1, n);
      }
    };
    rec(0, {});
    expect(wins).toBeGreaterThanOrEqual(15);
    expect(coalitions.size).toBe(5);
    expect(noDealWins).toBe(0);
  });
});

describe("the storm twist", () => {
  it("buying everyone off with public demands looks like 3/4 before the storm, then breaks the budget", () => {
    const payOff: Agreement = { policies: { access: "lift", roof: "full", late: "nightly", students: "three", market: "weekly" }, deals: [] };
    expect(legalCheck(payOff, false).valid).toBe(true);
    expect(outcome(payOff).accepting.length).toBe(3);
    expect(legalCheck(payOff, true).cost).toBe(110);
    const r = validate(evidenceFor(payOff));
    expect(!r.ok && r.reason).toMatch(/OVER BUDGET/);
  });
});

describe("failing proposals", () => {
  it("ramp only is void (§7) even with broad support", () => {
    const a: Agreement = { ...COMPROMISE, policies: { ...base, access: "ramp" } };
    expect(evaluateAll(a).cinema.accepts).toBe(true);
    const r = validate(evidenceFor(a));
    expect(!r.ok && r.reason).toMatch(/VOID under §7/);
  });
  it("no accessibility at all is void", () => {
    const { access: _drop, ...rest } = base;
    void _drop;
    expect(validate(evidenceFor({ ...COMPROMISE, policies: rest })).ok).toBe(false);
  });
  it("public demands everywhere are over budget after the storm", () => {
    const a: Agreement = { policies: Object.fromEntries(POLICY_IDS.map((p) => [p, POLICIES[p].options[1].key])), deals: [] };
    expect(legalCheck(a, false).cost).toBeLessThanOrEqual(100); // looked affordable before the news…
    expect(legalCheck(a).cost).toBeGreaterThan(100);
    const r = validate(evidenceFor(a));
    expect(!r.ok && r.reason).toMatch(/OVER BUDGET/);
  });
  it("patched roof → cinema veto", () => {
    const a: Agreement = { ...COMPROMISE, policies: { ...base, roof: "patch" } };
    expect(evaluateAll(a).cinema.veto).toBeTruthy();
  });
  it("without deals the compromise package fails", () => {
    expect(validate(evidenceFor({ ...COMPROMISE, deals: [] })).ok).toBe(false);
  });
  it("conflicting deal (quiet weeknights + every night) is rejected", () => {
    const a: Agreement = { ...COMPROMISE, policies: { ...base, late: "nightly" } };
    expect(validate(evidenceFor(a)).ok).toBe(false);
  });
  it("deal requiring a missing policy is rejected", () => {
    const { market: _m, ...rest } = base;
    void _m;
    const r = validate(evidenceFor({ policies: rest, deals: ["quiet", "curators", "pitch"] }));
    expect(!r.ok && r.reason).toMatch(/Stall pitch fees/);
  });
  it("deal tokens must have been unlocked by a plausible question", () => {
    const missingCinema = ALL_REVEALS.filter((r) => r.group !== "cinema");
    const r = validate(evidenceFor(COMPROMISE, { reveals: missingCinema }));
    expect(!r.ok && r.reason).toMatch(/Stall pitch fees/);
    // forged keyword reveal (question does not actually unlock it)
    const forged = [...missingCinema, { group: "cinema", question: "nice weather", via: "words" }];
    expect(validate(evidenceFor(COMPROMISE, { reveals: forged })).ok).toBe(false);
    // AI-classified reveal must at least be a real question
    expect(validate(evidenceFor(COMPROMISE, { reveals: [...missingCinema, { group: "cinema", question: "x", via: "ai" }] })).ok).toBe(false);
    expect(validate(evidenceFor(COMPROMISE, { reveals: [...missingCinema, { group: "cinema", question: "What keeps you awake at night, Olena?", via: "ai" }] })).ok).toBe(true);
  });
  it("news must be acknowledged; UI-claimed approvals are ignored", () => {
    expect(validate(evidenceFor(COMPROMISE, { newsAcknowledged: false })).ok).toBe(false);
    const fake = { ...evidenceFor({ policies: { access: "lift" }, deals: [] }), approvals: { residents: 100, students: 100, business: 100, cinema: 100 } };
    expect(validate(fake).ok).toBe(false);
  });
  it("malformed input fails gracefully", () => {
    expect(validate(null).ok).toBe(false);
    expect(validate({ agreement: { policies: { roof: "golden" }, deals: [] }, newsAcknowledged: true, reveals: [] }).ok).toBe(false);
    expect(validate({ agreement: { policies: { access: "lift" }, deals: ["bribe"] }, newsAcknowledged: true, reveals: [] }).ok).toBe(false);
    expect(validate({ agreement: COMPROMISE, newsAcknowledged: true }).ok).toBe(false);
    expect(sanitizeAgreement({ policies: { parking: "cars" }, deals: [] })).toBeNull();
  });
});

describe("free-form dialogue", () => {
  it("asking WHY about a position (or straight at the hidden need) reveals, with varied phrasing", () => {
    const yes: [Parameters<typeof ask>[0], string][] = [
      ["residents", "Why are you against late screenings?"],
      ["residents", "is it about the late nights?"],
      ["residents", "Would weekends be ok?"],
      ["residents", "Do your neighbours work early?"],
      ["students", "would you accept fewer discount nights?"],
      ["students", "Would one cheap night be enough?"],
      ["students", "Do you want a say in the films"],
      ["business", "does the market really need to be weekly"],
      ["business", "What do the shops need?"],
      ["business", "Would a monthly market work?"],
      ["cinema", "how will you survive the winter?"],
      ["cinema", "is it about money?"],
      ["cinema", "How's the cinema doing financially?"],
      ["cinema", "What else do you need besides the roof?"],
    ];
    for (const [g, q] of yes) expect(ask(g, q, false).reveals, q).toBe(g);
  });
  it("one honest why-question is enough (bare 'why?' means 'why that demand?')", () => {
    for (const g of ["residents", "students", "business", "cinema"] as const) {
      expect(ask(g, "Why?", false).reveals).toBe(g);
      expect(ask(g, "What is the reason for your demand?", false).reveals).toBe(g);
      expect(ask(g, "why is the pigeon running?", false).reveals).toBeUndefined();
    }
  });
  it("plain position questions and small talk do not reveal", () => {
    expect(ask("residents", "hello!", false).reveals).toBeUndefined();
    expect(ask("residents", "What do you want?", false).reveals).toBeUndefined();
    expect(ask("students", "What are your demands?", false).reveals).toBeUndefined();
    expect(ask("cinema", "how bad is the roof", false).reveals).toBeUndefined();
    expect(ask("cinema", "How much does the roof cost?", false).reveals).toBeUndefined();
    expect(ask("business", "blorp", false).reveals).toBeUndefined();
    expect(detectTopics("tell me about the pigeon")).toContain("pigeon");
  });
  it("a generic probe earns a clue; any real follow-up then reveals (two-step)", () => {
    for (const g of ["residents", "students", "business", "cinema"] as const) {
      for (const chip of SUGGESTED_QUESTIONS[g]) expect(ask(g, chip, false).reveals, chip).toBeUndefined();
      const c = ask(g, "What do you really need?", false);
      expect(c.reveals).toBeUndefined();
      expect(c.primes).toBe(true);
      expect(ask(g, "go on, what is it?", false, true).reveals).toBe(g);
      expect(ask(g, "thanks!", false, true).reveals).toBeUndefined();
      // meaningless filler after a clue no longer unlocks anything (assessment: "ok"/gibberish shortcut)
      for (const junk of ["ok", "asdf", "lol", "hmm"]) expect(ask(g, junk, false, true).reveals, junk).toBeUndefined();
      expect(ask(g, "tell me more", false, true).reveals).toBe(g);
    }
    const twoStep: Reveal = { group: "cinema", primer: "What keeps you up at night?", question: "how do you get through the year?", via: "words" };
    expect(revealPlausible(twoStep)).toBe(true);
    expect(revealPlausible({ ...twoStep, question: "what is it?" })).toBe(true);
    expect(revealPlausible({ ...twoStep, primer: "nice weather", question: "what is it?" })).toBe(false);
  });
  it("re-asking does not re-reveal but names the deal", () => {
    const r = ask("cinema", "money?", true);
    expect(r.reveals).toBeUndefined();
    expect(r.text).toContain(DEALS.pitch.name);
  });
  it("the e2e solver's questions reveal", () => {
    for (const r of ALL_REVEALS) expect(revealPlausible(r)).toBe(true);
  });
});

describe("defend-your-proposal beat (flavour only)", () => {
  it("objection follows the package and reactions never throw", () => {
    expect(objectionFor(COMPROMISE).kind).toBe("lift");
    expect(objectionFor({ policies: { access: "ramp" }, deals: [] }).kind).toBe("cost");
    expect(reactTo("It's the law, and everyone deserves the balcony", "lift")).toMatch(/Sustained/);
    expect(reactTo("", "lift")).toMatch(/stares/);
    expect(reactTo("bananas", "cost")).toMatch(/Eloquent/);
  });
});
