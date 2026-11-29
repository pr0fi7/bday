import { describe, expect, it } from "vitest";
import { validate, checkFailedRun } from "../validate";
import { liqPrice, simulate, type OrderInput, type Side } from "../engine";
import { DATES, START_DAY, LAST_DAY, BARS, FIN_RATE_DAILY, SYMBOLS, GOAL_EQUITY, HARD_GOAL_EQUITY, FLOOR_EQUITY, type Sym } from "../data";
import { availableMargin, precheck } from "../engine";
import { guide, hints } from "../hints";
import { evaluateRisk } from "../riskdesk";
import { fibLevels } from "../drawings";

const D = (s: string) => DATES.indexOf(s);
const D0402 = D("2025-04-02");
const D0404 = D("2025-04-04");
const D0407 = D("2025-04-07");
const D0408 = D("2025-04-08");
const short3 = (symbol: Sym): OrderInput => ({ placedDay: D0402, symbol, action: "open", side: "short", notional: 12000, leverage: 3 });
const short2 = (symbol: Sym): OrderInput => ({ placedDay: D0402, symbol, action: "open", side: "short", notional: 8000, leverage: 2 });
/** Reference solution (birthday rules, goal $11,000): Liberation Day, short AAPL + TSLA with $4,000 margin each at 2×. */
const WIN: OrderInput[] = [short2("AAPL"), short2("TSLA")];
/** Hard mode (goal $12,500): the same read at 3×. */
const HARD_WIN: OrderInput[] = [short3("AAPL"), short3("TSLA")];
const WIN_BOOK = [
  { symbol: "AAPL", size: 0, stopPct: 10 },
  { symbol: "MSFT", size: 4000, stopPct: 1 },
  { symbol: "NVDA", size: 0, stopPct: 10 },
  { symbol: "TSLA", size: 2000, stopPct: 5 },
  { symbol: "GOOGL", size: 4000, stopPct: 2 },
];
const reason = (r: ReturnType<typeof validate>) => (r.ok ? "" : r.reason);
const pair = (day: number, side: Side, syms: Sym[], L: number, margin = 4000): OrderInput[] =>
  syms.map((symbol) => ({ placedDay: day, symbol, action: "open", side, notional: margin * L, leverage: L }));
// A failed run: buying the dip right before Liberation Day (1×).
const BUST: OrderInput[] = pair(D0402, "long", ["AAPL", "TSLA"], 1);

describe("data integrity", () => {
  it("uses the real bundled bars", () => {
    expect(DATES[START_DAY]).toBe("2025-03-24");
    expect([GOAL_EQUITY, FLOOR_EQUITY, HARD_GOAL_EQUITY]).toEqual([11_000, 8_000, 12_500]);
    // the Liberation Day decision comes 7 sessions (≈ 8 s at 1×) into the tape
    expect(D0402 - START_DAY).toBe(7);
    expect(BARS.AAPL[D0402 + 1]).toMatchObject({ date: "2025-04-03", open: 205.54 });
  });
});

describe("engine — fills and leverage math", () => {
  it("fills orders at the NEXT session's open (no look-ahead)", () => {
    const s = simulate(HARD_WIN, D0402 + 1);
    const f = s.fills.find((x) => x.order.symbol === "AAPL")!;
    expect(f.date).toBe("2025-04-03");
    expect(f.price).toBe(BARS.AAPL[D0402 + 1].open);
    expect(simulate(WIN, D0402).fills).toHaveLength(0);
  });
  it("margin = notional / leverage; liquidation price = entry ± 50% of margin per share; financing on the borrowed part", () => {
    const s = simulate(HARD_WIN, D0402 + 1);
    const p = s.positions.TSLA!;
    expect(p.margin).toBeCloseTo(4000, 9);
    expect(s.usedMargin).toBeCloseTo(8000, 9);
    // short 3×: liquidation 1/6 above entry
    expect(liqPrice(p)).toBeCloseTo(265.29 * (1 + 0.5 / 3), 6);
    expect(p.financing).toBeCloseTo(8000 * FIN_RATE_DAILY, 9);
    expect(s.fees).toBeCloseTo(24, 9);
    // equity = 10,000 − fees − financing + unrealized
    const unreal = 12000 - p.shares * BARS.TSLA[D0402 + 1].close + 12000 - s.positions.AAPL!.shares * BARS.AAPL[D0402 + 1].close;
    expect(s.equity).toBeCloseTo(10000 - 24 - 2 * 8000 * FIN_RATE_DAILY + unreal, 6);
  });
  it("rejects margin-cap and buying-power breaches at execution", () => {
    const s = simulate(
      [
        ...pair(START_DAY, "long", ["AAPL", "MSFT"], 5),
        { placedDay: START_DAY, symbol: "NVDA", action: "open", side: "long", notional: 9000, leverage: 3 },
        { placedDay: START_DAY + 1, symbol: "AAPL", action: "open", side: "long", notional: 500, leverage: 5 },
      ],
      START_DAY + 2,
    );
    expect(s.fills.map((f) => f.status)).toEqual(["filled", "filled", "rejected", "rejected"]);
    expect(s.fills[2].reason).toMatch(/buying power/);
    expect(s.fills[3].reason).toMatch(/cap/);
  });
});

describe("engine — liquidation (real high/low, gaps fill at the open)", () => {
  it("5× on the wrong side: TSLA liquidated intraday at its liquidation price on 04-04 → bust that close", () => {
    const s = simulate(pair(D0402, "long", ["AAPL", "TSLA"], 5), LAST_DAY);
    const liq = s.fills.filter((f) => f.kind === "liquidation");
    expect(liq.map((f) => [f.order.symbol, f.date, !!f.gap])).toEqual([["TSLA", "2025-04-04", false]]);
    expect(liq[0].price).toBeCloseTo(265.29 * 0.9, 6); // the 04-04 low (236) went through 238.76
    expect(s.status).toBe("bust");
    expect(s.endDay).toBe(D("2025-04-04"));
  });
  it("an opening gap through the liquidation price fills at the open — you lose more than the buffer", () => {
    const s = simulate([{ placedDay: D0402, symbol: "AAPL", action: "open", side: "long", notional: 5000, leverage: 5 }], D0407);
    const f = s.fills.find((x) => x.kind === "liquidation")!;
    expect(f).toMatchObject({ date: "2025-04-07", gap: true, price: 177.2 }); // liquidation price was 184.99
    expect(-f.realized!).toBeGreaterThan(1000 * 0.5); // more than the 50% of margin a clean liquidation costs
    expect(s.status).toBe("running");
  });
  it("1× never liquidates in this tape", () => {
    expect(simulate(pair(D0402, "long", ["AAPL", "TSLA"], 1), LAST_DAY).liquidations).toBe(0);
  });
});

describe("engine — brackets", () => {
  const one = (o: Partial<OrderInput>): OrderInput => ({ placedDay: D("2025-04-01"), symbol: "AAPL", action: "open", side: "long", notional: 2000, ...o });
  it("a stop that the open gaps through fills at the open (worse than the stop)", () => {
    const s = simulate([one({ slPct: 3 })], D("2025-04-03"));
    const f = s.fills.find((x) => x.kind === "stop")!;
    expect(f).toMatchObject({ date: "2025-04-03", gap: true, price: 205.54 });
  });
  it("a stop inside the day's range fills at the stop — even on the entry day", () => {
    const s = simulate([one({ symbol: "TSLA", side: "short", slPct: 5 })], D("2025-04-02"));
    const f = s.fills.find((x) => x.kind === "stop")!;
    expect(f.date).toBe("2025-04-02");
    expect(f.price).toBeCloseTo(254.6 * 1.05, 6);
  });
  it("take-profit: gap fills at the (better) open, otherwise at the level", () => {
    const gap = simulate([{ ...short3("AAPL"), notional: 2000, leverage: 1, tpPct: 5 }], D("2025-04-04"));
    expect(gap.fills.find((x) => x.kind === "takeprofit")).toMatchObject({ date: "2025-04-04", gap: true, price: 193.89 });
    const touch = simulate([{ ...short3("TSLA"), notional: 2000, leverage: 1, tpPct: 10 }], D("2025-04-04"));
    const t = touch.fills.find((x) => x.kind === "takeprofit")!;
    expect(t.date).toBe("2025-04-04");
    expect(t.price).toBeCloseTo(265.29 * 0.9, 6);
  });
  it("if stop and take-profit are both inside one day's range, the stop counts first", () => {
    const s = simulate([{ placedDay: D0408, symbol: "TSLA", action: "open", side: "long", notional: 2000, slPct: 0.3, tpPct: 20 }], D("2025-04-09"));
    const exits = s.fills.filter((x) => x.kind === "stop" || x.kind === "takeprofit");
    expect(exits).toHaveLength(1);
    expect(exits[0].kind).toBe("stop");
    expect(exits[0].price).toBeCloseTo(224.69 * 0.997, 6);
  });
  it("brackets can be moved later (bracket action, from the next open)", () => {
    const s = simulate([one({}), { placedDay: D("2025-04-02"), symbol: "AAPL", action: "bracket", sl: 210, tp: null }], D("2025-04-03"));
    expect(s.fills.find((x) => x.kind === "bracket")?.status).toBe("filled");
    expect(s.fills.find((x) => x.kind === "stop")).toMatchObject({ date: "2025-04-03", gap: true, price: 205.54 });
  });
});

describe("engine — limit orders (GTC)", () => {
  const buy = (limitPrice: number): OrderInput => ({ placedDay: D0402, symbol: "AAPL", action: "open", side: "long", notional: 2000, type: "limit", limitPrice });
  it("fills at the open when the open is better than the limit", () => {
    const s = simulate([buy(200)], D("2025-04-04"));
    expect(s.fills).toHaveLength(1);
    expect(s.fills[0]).toMatchObject({ kind: "limit", date: "2025-04-04", price: 193.89 });
  });
  it("fills at the limit when the day's range touches it", () => {
    const s = simulate([buy(204)], D("2025-04-03"));
    expect(s.fills[0]).toMatchObject({ kind: "limit", date: "2025-04-03", price: 204 });
  });
  it("keeps working while untouched and can be cancelled", () => {
    expect(simulate([buy(150)], D0408).working.map((w) => w.idx)).toEqual([0]);
    const s = simulate([buy(200), { placedDay: D("2025-04-03"), symbol: "AAPL", action: "cancel", ref: 0 }], D0408);
    expect(s.fills.map((f) => f.kind)).toEqual(["cancel"]);
    expect(s.working).toHaveLength(0);
  });
  it("a sell limit filled intraday cannot take profit the same day, but its stop is live", () => {
    const o: OrderInput = { placedDay: D("2025-04-01"), symbol: "TSLA", action: "open", side: "short", notional: 2000, type: "limit", limitPrice: 280, tpPct: 5 };
    const s = simulate([o], D("2025-04-02"));
    expect(s.fills[0]).toMatchObject({ kind: "limit", price: 280 });
    expect(s.positions.TSLA).toBeDefined(); // the 04-02 low (251.27) is below the TP but came before the fill
  });
});

describe("balance (documented in SOLUTION.md)", () => {
  const pairs: [Sym, Sym][] = [];
  for (let i = 0; i < SYMBOLS.length; i++) for (let j = i + 1; j < SYMBOLS.length; j++) pairs.push([SYMBOLS[i], SYMBOLS[j]]);
  const short = (L: number) => pair(D0402, "short", ["AAPL", "TSLA"], L);
  it("the Liberation-Day short wins at every leverage — faster with more", () => {
    expect(simulate(short(1), LAST_DAY)).toMatchObject({ status: "won", endDay: D0408 });
    expect(simulate(short(2), LAST_DAY)).toMatchObject({ status: "won", endDay: D0404 });
    expect(simulate(short(2), LAST_DAY).equity).toBeCloseTo(11428.4, 0);
    expect(simulate(short(3), LAST_DAY)).toMatchObject({ status: "won", endDay: D0404 });
    expect(simulate(pair(D("2025-04-08"), "long", ["NVDA", "TSLA"], 2), LAST_DAY).status).toBe("won"); // buy the panic
  });
  it("Hard mode (+25%) needs leverage: 1× falls short, 2× wins on 04-08, 3× on 04-07", () => {
    const g = { goal: HARD_GOAL_EQUITY };
    expect(simulate(short(1), LAST_DAY, g).status).not.toBe("won");
    expect(simulate(short(2), LAST_DAY, g)).toMatchObject({ status: "won", endDay: D0408 });
    expect(simulate(short(3), LAST_DAY, g)).toMatchObject({ status: "won", endDay: D0407 });
  });
  it("doing nothing never wins; buying the top busts", () => {
    expect(simulate([], LAST_DAY).status).toBe("expired");
    for (const L of [2, 3, 5]) expect(simulate(pair(START_DAY, "long", ["AAPL", "TSLA"], L), LAST_DAY).status).toBe("bust");
    for (const L of [2, 3, 5]) expect(simulate(pair(D0402, "long", ["AAPL", "TSLA"], L), LAST_DAY).status).toBe("bust");
  });
  it("reckless max leverage on the wrong side is liquidated and busts", () => {
    for (const [side, day] of [["long", D0402], ["short", D("2025-04-04")]] as [Side, number][]) {
      const s = simulate(pair(day, side, ["AAPL", "TSLA"], 5), LAST_DAY);
      expect(s.status).toBe("bust");
      expect(s.liquidations).toBeGreaterThan(0);
    }
  });
  it("random day / side / pair, held: winnable but far from automatic (documented rates)", () => {
    const rates: Record<number, { win: number; bust: number }> = {};
    for (const L of [1, 2, 3, 5]) {
      let w = 0,
        b = 0,
        n = 0;
      for (let d = START_DAY; d < LAST_DAY - 3; d++)
        for (const side of ["long", "short"] as Side[])
          for (const pr of pairs) {
            const s = simulate(pair(d, side, pr, L), LAST_DAY);
            n++;
            if (s.status === "won") w++;
            if (s.status === "bust") b++;
          }
      rates[L] = { win: w / n, bust: b / n };
    }
    expect(rates[1].win).toBeLessThan(0.4);
    for (const L of [1, 2, 3, 5]) expect(rates[L].win).toBeLessThan(0.55);
    for (const L of [2, 3, 5]) expect(rates[L].bust).toBeGreaterThan(0.2);
    expect(rates[5].bust).toBeGreaterThan(rates[1].bust);
  });
});

describe("account panel = engine rule", () => {
  it("available margin is exactly what the buying-power check allows", () => {
    const sim = simulate([], D0402);
    const orders = [short2("AAPL")];
    const avail = availableMargin(sim, orders);
    expect(avail).toBeCloseTo(10_000 - 4000 - 8, 6);
    // a further $4,000-margin 2× order fits ...
    expect(precheck(sim, orders, short2("TSLA"))).toBeNull();
    // ... but not once the remaining room is smaller than margin + fee
    const big = [short2("AAPL"), short2("TSLA")];
    expect(availableMargin(sim, big)).toBeLessThan(4000);
    expect(precheck(sim, big, short2("NVDA"))).toMatch(/buying power/);
  });
});

describe("hints", () => {
  it("3 hints, guided finish 3–7 steps", () => {
    expect(hints).toHaveLength(3);
    expect(guide.length).toBeGreaterThanOrEqual(3);
    expect(guide.length).toBeLessThanOrEqual(7);
  });
});

describe("drawings", () => {
  it("Fibonacci levels: first click = 100%, second click = 0", () => {
    const lv = fibLevels({ i: 10, price: 200 }, { i: 20, price: 100 });
    expect(lv.map((l) => +l.price.toFixed(2))).toEqual([100, 123.6, 138.2, 150, 161.8, 178.6, 200]);
  });
});

describe("validate — trade mode", () => {
  it("accepts the winning order log", () => {
    expect(validate({ mode: "trade", orders: WIN, claimDay: D0404 })).toEqual({ ok: true });
  });
  it("Hard mode: the $12,500 goal is re-checked", () => {
    expect(validate({ mode: "trade", orders: HARD_WIN, claimDay: D0407, hard: true })).toEqual({ ok: true });
    expect(reason(validate({ mode: "trade", orders: WIN, claimDay: D0404, hard: true }))).toMatch(/12,500/);
    // in normal mode the 3× run is already over on 04-04
    expect(validate({ mode: "trade", orders: HARD_WIN, claimDay: D0404 })).toEqual({ ok: true });
  });
  it("accepts a log with limits, brackets and cancels (re-simulated)", () => {
    const orders: OrderInput[] = [
      { placedDay: START_DAY, symbol: "NVDA", action: "open", side: "long", notional: 1000, type: "limit", limitPrice: 50 },
      { placedDay: START_DAY + 1, symbol: "NVDA", action: "cancel", ref: 0 },
      { ...short3("AAPL"), slPct: 8 },
      { ...short3("TSLA"), tpPct: 20 },
    ];
    expect(validate({ mode: "trade", orders, claimDay: simulate(orders, LAST_DAY).endDay })).toEqual({ ok: true });
  });
  it("rejects a claim before the goal was actually reached", () => {
    expect(reason(validate({ mode: "trade", orders: WIN, claimDay: D0404 - 1 }))).toMatch(/goal/);
  });
  it("rejects a claim after the run already ended", () => {
    expect(validate({ mode: "trade", orders: WIN, claimDay: D0404 + 3 }).ok).toBe(false);
  });
  it("rejects orders placed on/after the claimed day (look-ahead)", () => {
    const o = [...WIN, { placedDay: D0404, symbol: "GOOGL", action: "close" }];
    expect(reason(validate({ mode: "trade", orders: o, claimDay: D0404 }))).toMatch(/after the claimed/);
  });
  it("rejects oversized margin and illegal leverage", () => {
    expect(reason(validate({ mode: "trade", orders: WIN.map((x) => ({ ...x, notional: 9000 })), claimDay: D0404 }))).toMatch(/cap/);
    expect(reason(validate({ mode: "trade", orders: WIN.map((x) => ({ ...x, notional: 40000, leverage: 10 })), claimDay: D0404 }))).toMatch(/leverage/);
  });
  it("rejects bogus cancels and garbage", () => {
    expect(validate({ mode: "trade", orders: [...WIN, { placedDay: D0402, symbol: "AAPL", action: "cancel", ref: 0 }], claimDay: D0404 }).ok).toBe(false);
    expect(validate({ mode: "trade", orders: [{ ...WIN[0], symbol: "GME" }], claimDay: D0404 }).ok).toBe(false);
    expect(validate({ mode: "trade", orders: "lol", claimDay: D0404 }).ok).toBe(false);
    expect(validate({ mode: "trade", orders: WIN, claimDay: 9999 }).ok).toBe(false);
    expect(validate(null).ok).toBe(false);
    expect(validate({ mode: "yolo" }).ok).toBe(false);
  });
  it("rejects a losing run", () => {
    const longs = WIN.map((x) => ({ ...x, side: "long" }));
    expect(validate({ mode: "trade", orders: longs, claimDay: D0404 }).ok).toBe(false);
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
  it("accepts 2 verified failed runs (or 2 revealed hints) as unlock, rejects fake ones", () => {
    const bust = simulate(BUST, D0408);
    expect(bust.status).toBe("running");
    expect(bust.equity).toBeLessThan(9_000);
    const run = { orders: BUST, endDay: D0408 };
    expect(checkFailedRun(run)).toBeNull();
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, run] } })).toEqual({ ok: true });
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run] } }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "hints" } })).toEqual({ ok: true });
    const tooShort = { orders: [], endDay: START_DAY + 1 };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, tooShort] } }).ok).toBe(false);
    const actuallyWon = { orders: WIN, endDay: D0404 };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK, unlock: { by: "attempts", failedRuns: [run, actuallyWon] } }).ok).toBe(false);
    // a Hard-mode run that made +10% but not +25% is a genuine failed Hard-mode attempt
    expect(checkFailedRun({ orders: WIN, endDay: D0404, hard: true })).toBeNull();
    expect(checkFailedRun({ orders: WIN, endDay: D0404 })).toMatch(/reached the goal/);
  });
  it("rejects books that are too small, too risky or malformed", () => {
    const u = { by: "organizer" };
    expect(validate({ mode: "riskdesk", book: WIN_BOOK.map((l) => ({ ...l, size: 1000 })), unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: WIN_BOOK.map((l) => ({ ...l, size: 2000, stopPct: 10 })), unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: [{ symbol: "MSFT", size: 10000, stopPct: 1 }], unlock: u }).ok).toBe(false);
    expect(validate({ mode: "riskdesk", book: "x", unlock: u }).ok).toBe(false);
  });
});
