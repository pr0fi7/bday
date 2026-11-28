import { describe, expect, it } from "vitest";
import { BARS, DATES, EVENTS, LAST_DAY, START_DAY, SYMBOLS } from "../data";
import { simulate, type OrderInput } from "../engine";
import { intradayPrice, partialBar } from "../intraday";
import { FLOOR_WARNING, pauseReason } from "../autopause";

const D0402 = DATES.indexOf("2025-04-02");
const D0408 = DATES.indexOf("2025-04-08");
const WIN: OrderInput[] = [
  { placedDay: D0402, symbol: "AAPL", action: "open", side: "short", notional: 4000 },
  { placedDay: D0402, symbol: "TSLA", action: "open", side: "short", notional: 4000 },
];

/** Replays the auto-play loop: which sessions does the tape stop on? */
function autoStops(orders: OrderInput[]) {
  const stops: string[] = [];
  let warned = false;
  for (let d = START_DAY + 1; d <= LAST_DAY; d++) {
    const s = simulate(orders, d);
    const r = pauseReason(s, warned);
    if (r?.floor) warned = true;
    if (r) stops.push(`${r.date}:${r.floor ? "floor" : r.kind}`);
    if (s.status !== "running") break;
  }
  return stops;
}

describe("intraday animation is cosmetic and faithful to the real bar", () => {
  it("stays inside the real high/low and ends exactly on the real OHLC", () => {
    for (const sym of SYMBOLS)
      for (const b of BARS[sym].slice(START_DAY, START_DAY + 30)) {
        for (let f = 0; f <= 1; f += 0.037) {
          const p = intradayPrice(b, f);
          expect(p).toBeGreaterThanOrEqual(b.low - 1e-9);
          expect(p).toBeLessThanOrEqual(b.high + 1e-9);
          const pb = partialBar(b, f);
          expect(pb.open).toBe(b.open);
          expect(pb.high).toBeLessThanOrEqual(b.high + 1e-9);
          expect(pb.low).toBeGreaterThanOrEqual(b.low - 1e-9);
        }
        expect(intradayPrice(b, 0)).toBeCloseTo(b.open, 9);
        expect(partialBar(b, 1)).toEqual({ open: b.open, high: b.high, low: b.low, close: b.close });
      }
  });
});

describe("auto-pause", () => {
  it("stops on every news day and on the goal for the reference run", () => {
    expect(autoStops(WIN)).toEqual(["2025-03-04:news", "2025-04-02:news", "2025-04-03:news", "2025-04-04:news", "2025-04-08:won"]);
  });
  it("a flat run sees all headlines and stops at the end of the tape", () => {
    const stops = autoStops([]);
    expect(stops.filter((x) => x.endsWith("news"))).toHaveLength(EVENTS.length);
    expect(stops.at(-1)).toBe(`${DATES[LAST_DAY]}:expired`);
  });
  it("warns once when equity nears the floor, then stops on the bust", () => {
    // chasing the crash: shorting NVDA + TSLA after the 04-03 collapse
    const late: OrderInput[] = (["NVDA", "TSLA"] as const).map((symbol) => ({
      placedDay: D0402 + 1, symbol, action: "open", side: "short", notional: 4000,
    }));
    const stops = autoStops(late);
    expect(stops.filter((x) => x.endsWith("floor"))).toHaveLength(1);
    expect(stops.at(-1)).toMatch(/:bust$/);
    expect(simulate(late, D0408).equity).toBeGreaterThan(FLOOR_WARNING); // no warning yet in crash week
  });
});
