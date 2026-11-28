import { describe, expect, it } from "vitest";
import { validate, checkFailedRun } from "../validate";
import { simulate, type OrderInput } from "../engine";
import { DATES, START_DAY, LAST_DAY, BARS } from "../data";
import { evaluateRisk } from "../riskdesk";

const D0402 = DATES.indexOf("2025-04-02");
const D0408 = DATES.indexOf("2025-04-08");
const WIN: OrderInput[] = [
  { placedDay: D0402, symbol: "AAPL", action: "open", side: "short", notional: 4000 },
  { placedDay: D0402, symbol: "TSLA", action: "open", side: "short", notional: 4000 },
];
const WIN_BOOK = [
  { symbol: "AAPL", size: 0, stopPct: 10 },
  { symbol: "MSFT", size: 4000, stopPct: 1 },
  { symbol: "NVDA", size: 0, stopPct: 10 },
  { symbol: "TSLA", size: 2000, stopPct: 5 },
  { symbol: "GOOGL", size: 4000, stopPct: 2 },
];
const reason = (r: ReturnType<typeof validate>) => (r.ok ? "" : r.reason);
// A failed run: buying the dip right before Liberation Day.
const BUST: OrderInput[] = WIN.map((o) => ({ ...o, side: "long" }));

describe("data integrity", () => {
  it("uses the real bundled bars", () => {
    expect(DATES[START_DAY]).toBe("2025-03-03");
    expect(BARS.AAPL[D0402 + 1]).toMatchObject({ date: "2025-04-03", open: 205.54 });
  });
});

describe("engine", () => {
  it("fills orders at the NEXT session's open (no look-ahead)", () => {
    const s = simulate(WIN, D0402 + 1);
    const f = s.fills.find((x) => x.order.symbol === "AAPL")!;
    expect(f.date).toBe("2025-04-03");
    expect(f.price).toBe(BARS.AAPL[D0402 + 1].open);
    expect(simulate(WIN, D0402).fills).toHaveLength(0);
  });
  it("rejects leverage and per-asset cap breaches at execution", () => {
    const s = simulate(
      [
        { placedDay: START_DAY, symbol: "AAPL", action: "open", side: "long", notional: 4000 },
        { placedDay: START_DAY, symbol: "MSFT", action: "open", side: "long", notional: 4000 },
        { placedDay: START_DAY, symbol: "NVDA", action: "open", side: "long", notional: 4000 },
        { placedDay: START_DAY + 1, symbol: "AAPL", action: "open", side: "long", notional: 500 },
      ],
      START_DAY + 2,
    );
    expect(s.fills.map((f) => f.status)).toEqual(["filled", "filled", "rejected", "rejected"]);
  });
  it("reaches the goal on 2025-04-08 with the reference solution", () => {
    const s = simulate(WIN, LAST_DAY);
    expect(s.status).toBe("won");
    expect(s.endDay).toBe(D0408);
    expect(s.equity).toBeGreaterThan(11_200);
  });
});

describe("validate — trade mode", () => {
  it("accepts the winning order log", () => {
    expect(validate({ mode: "trade", orders: WIN, claimDay: D0408 })).toEqual({ ok: true });
  });
  it("rejects a claim before the goal was actually reached", () => {
    expect(reason(validate({ mode: "trade", orders: WIN, claimDay: D0408 - 1 }))).toMatch(/goal/);
  });
  it("rejects a claim after the run already ended", () => {
    expect(validate({ mode: "trade", orders: WIN, claimDay: D0408 + 3 }).ok).toBe(false);
  });
  it("rejects orders placed on/after the claimed day (look-ahead)", () => {
    const o = [...WIN, { placedDay: D0408, symbol: "GOOGL", action: "close" }];
    expect(reason(validate({ mode: "trade", orders: o, claimDay: D0408 }))).toMatch(/after the claimed/);
  });
  it("rejects oversized orders", () => {
    const o = WIN.map((x) => ({ ...x, notional: 6000 }));
    expect(reason(validate({ mode: "trade", orders: o, claimDay: D0408 }))).toMatch(/cap/);
  });
  it("rejects unknown symbols and garbage", () => {
    expect(validate({ mode: "trade", orders: [{ ...WIN[0], symbol: "GME" }], claimDay: D0408 }).ok).toBe(false);
    expect(validate({ mode: "trade", orders: "lol", claimDay: D0408 }).ok).toBe(false);
    expect(validate({ mode: "trade", orders: WIN, claimDay: 9999 }).ok).toBe(false);
    expect(validate(null).ok).toBe(false);
    expect(validate({ mode: "yolo" }).ok).toBe(false);
  });
  it("rejects a losing run", () => {
    const longs = WIN.map((x) => ({ ...x, side: "long" }));
    expect(validate({ mode: "trade", orders: longs, claimDay: D0408 }).ok).toBe(false);
  });
});

describe("validate — Risk Desk", () => {
  it("default book fails the loss limit; the reference book passes", () => {
    expect(evaluateRisk(WIN_BOOK).ok).toBe(true);
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "organizer" } })).toEqual({ ok: true });
  });
  it("rejects a locked Risk Desk", () => {
    expect(reason(validate({ mode: "riskdesk", book: WIN_BOOK }))).toMatch(/locked/);
    expect(reason(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [] } }))).toMatch(/failed attempts/);
  });
  it("accepts 3 verified failed runs as unlock, rejects fake ones", () => {
    // abandoned on 04-08, deep in the red
    const bust = simulate(BUST, D0408);
    expect(bust.status).toBe("running");
    expect(bust.equity).toBeLessThan(9_000);
    const run = { orders: BUST, endDay: D0408 };
    expect(checkFailedRun(run)).toBeNull();
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, run, run] } })).toEqual({ ok: true });
    const tooShort = { orders: [], endDay: START_DAY + 1 };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, run, tooShort] } }).ok).toBe(false);
    const actuallyWon = { orders: WIN, endDay: D0408 };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, run, actuallyWon] } }).ok).toBe(false);
  });
  it("rejects books that are too small, too risky or malformed", () => {
    const u = { by: "organizer" };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK.map((l) => ({ ...l, size: 1000 })), unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: WIN_BOOK.map((l) => ({ ...l, size: 2000, stopPct: 10 })), unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: [{ symbol: "MSFT", size: 10000, stopPct: 1 }], unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: "x", unlock: u }).ok).toBe(false);
  });
});
